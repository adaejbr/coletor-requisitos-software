import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { FieldPath, getFirestore } from 'firebase-admin/firestore'
import { isDeepStrictEqual } from 'node:util'

const pageSize = 250
const sourceCollections = ['respostas', 'calculos']
const mode = process.argv[2] ?? '--dry-run'

function showUsage() {
  console.log(`Usage:
  npm run firestore:migrate:dry-run
  npm run firestore:migrate:apply
  npm run firestore:migrate:verify

Set FIREBASE_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS first.`)
}

if (mode === '--help') {
  showUsage()
  process.exit(0)
}

if (!['--dry-run', '--apply', '--verify'].includes(mode)) {
  showUsage()
  throw new Error(`Unknown migration mode: ${mode}`)
}

const projectId = process.env.FIREBASE_PROJECT_ID
if (!projectId) {
  throw new Error('FIREBASE_PROJECT_ID is required; no Firebase project was selected.')
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error('GOOGLE_APPLICATION_CREDENTIALS must point to a local service-account file.')
}

const app = initializeApp({
  credential: applicationDefault(),
  projectId,
})
const db = getFirestore(app)

async function getDocuments(refs) {
  const snapshots = []
  for (let offset = 0; offset < refs.length; offset += pageSize) {
    snapshots.push(...await db.getAll(...refs.slice(offset, offset + pageSize)))
  }
  return snapshots
}

async function migrateCollection(collectionName) {
  let lastDocument = null
  let sourceCount = 0
  let createdCount = 0
  let existingCount = 0

  while (true) {
    let sourceQuery = db.collection(collectionName)
      .orderBy(FieldPath.documentId())
      .limit(pageSize)
    if (lastDocument) {
      sourceQuery = sourceQuery.startAfter(lastDocument)
    }

    const page = await sourceQuery.get()
    if (page.empty) break
    lastDocument = page.docs[page.docs.length - 1]
    sourceCount += page.size

    const clientIds = new Set()
    for (const sourceDocument of page.docs) {
      const data = sourceDocument.data()
      if (typeof data.idCliente !== 'string' || !data.idCliente) {
        throw new Error(`${collectionName} contains a record without a valid idCliente.`)
      }
      if (typeof data.idAplicacao !== 'string' || !data.idAplicacao) {
        throw new Error(`${collectionName} contains a record without a valid idAplicacao.`)
      }
      clientIds.add(data.idCliente)
    }

    const clientSnapshots = await getDocuments(
      [...clientIds].map((clientId) => db.collection('clientes').doc(clientId)),
    )
    for (const clientSnapshot of clientSnapshots) {
      const clientData = clientSnapshot.data()
      if (!clientSnapshot.exists || !clientData || typeof clientData.ownerId !== 'string') {
        throw new Error(`${collectionName} references a missing or invalid client document.`)
      }
      if (clientData.sharedWith !== undefined && !Array.isArray(clientData.sharedWith)) {
        throw new Error(`${collectionName} references a client with invalid sharedWith data.`)
      }
    }

    const destinationRefs = page.docs.map((sourceDocument) =>
      db.collection('clientes')
        .doc(sourceDocument.data().idCliente)
        .collection(collectionName)
        .doc(sourceDocument.id),
    )
    const destinationSnapshots = await getDocuments(destinationRefs)
    const documentsToCreate = []

    for (let index = 0; index < page.docs.length; index += 1) {
      const sourceDocument = page.docs[index]
      const destinationSnapshot = destinationSnapshots[index]
      const sourceData = sourceDocument.data()

      if (destinationSnapshot.exists) {
        if (!isDeepStrictEqual(sourceData, destinationSnapshot.data())) {
          throw new Error(`${collectionName} has a destination record that differs from its source.`)
        }
        existingCount += 1
      } else if (mode === '--verify') {
        throw new Error(`${collectionName} is missing one or more destination records.`)
      } else {
        documentsToCreate.push({
          ref: destinationRefs[index],
          data: sourceData,
        })
      }
    }

    if (mode === '--apply' && documentsToCreate.length > 0) {
      const batch = db.batch()
      for (const document of documentsToCreate) {
        batch.create(document.ref, document.data)
      }
      await batch.commit()
      createdCount += documentsToCreate.length
    } else if (mode === '--dry-run') {
      createdCount += documentsToCreate.length
    }
  }

  console.log(
    `${collectionName}: source=${sourceCount}, ` +
    `${mode === '--verify' ? 'verified' : mode === '--apply' ? 'created' : 'planned'}=${mode === '--verify' ? existingCount : createdCount}, ` +
    `alreadyPresent=${mode === '--verify' ? 0 : existingCount}`,
  )
}

try {
  console.log(`Firestore project: ${projectId}; mode: ${mode}`)
  for (const collectionName of sourceCollections) {
    await migrateCollection(collectionName)
  }
  console.log('Legacy source collections were not modified or deleted.')
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
