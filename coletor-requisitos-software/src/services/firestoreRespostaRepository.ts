import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { firebaseDb } from '../config/firebase'
import type { RespostaBriefing } from '../types/briefing'
import { validarRespostaBriefing } from '../utils/validators'

const COLLECTION_RESPOSTAS = 'respostas'

function getDb(): Firestore {
  return firebaseDb
}

function respostaFromDoc(doc: DocumentData): RespostaBriefing {
  const data = doc.data()
  return {
    id: doc.id,
    idCliente: data.idCliente,
    idAplicacao: data.idAplicacao,
    idFormulario: data.idFormulario,
    versaoFormulario: data.versaoFormulario,
    snapshotFormulario: data.snapshotFormulario,
    respostas: data.respostas ?? {},
    status: data.status ?? 'rascunho',
    criadoEm: data.criadoEm?.toDate?.()?.toISOString() ?? data.criadoEm ?? new Date().toISOString(),
    atualizadoEm: data.atualizadoEm?.toDate?.()?.toISOString() ?? data.atualizadoEm ?? new Date().toISOString(),
    concluidoEm: data.concluidoEm?.toDate?.()?.toISOString() ?? data.concluidoEm,
  }
}

export const firestoreRespostaRepository = {
  async listarTodos(): Promise<RespostaBriefing[]> {
    try {
      const db = getDb()
      const snapshot = await getDocs(collection(db, COLLECTION_RESPOSTAS))
      return snapshot.docs.map((doc) => validarRespostaBriefing(respostaFromDoc(doc)))
    } catch (error) {
      console.error('Erro ao listar respostas de briefing:', error)
      throw error
    }
  },

  async listarPorAplicacao(idCliente: string, idAplicacao: string): Promise<RespostaBriefing[]> {
    try {
      const db = getDb()
      const q = query(
        collection(db, COLLECTION_RESPOSTAS),
        where('idCliente', '==', idCliente),
        where('idAplicacao', '==', idAplicacao),
        orderBy('atualizadoEm', 'desc'),
      )
      const snapshot = await getDocs(q)
      return snapshot.docs.map((doc) => validarRespostaBriefing(respostaFromDoc(doc)))
    } catch (error) {
      console.error('Erro ao listar respostas por aplicação:', error)
      throw error
    }
  },

  async buscarPorFormularioEAplicacao(
    idCliente: string,
    idAplicacao: string,
    idFormulario: string,
  ): Promise<RespostaBriefing | null> {
    try {
      const db = getDb()
      const q = query(
        collection(db, COLLECTION_RESPOSTAS),
        where('idCliente', '==', idCliente),
        where('idAplicacao', '==', idAplicacao),
        where('idFormulario', '==', idFormulario),
      )
      const snapshot = await getDocs(q)
      if (snapshot.empty) return null
      return validarRespostaBriefing(respostaFromDoc(snapshot.docs[0]))
    } catch (error) {
      console.error('Erro ao buscar resposta por formulário e aplicação:', error)
      throw error
    }
  },

  async salvar(resposta: RespostaBriefing): Promise<RespostaBriefing> {
    try {
      const respostaValidada = validarRespostaBriefing(resposta)
      const db = getDb()
      const docRef = doc(db, COLLECTION_RESPOSTAS, respostaValidada.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        await updateDoc(docRef, {
          idCliente: respostaValidada.idCliente,
          idAplicacao: respostaValidada.idAplicacao,
          idFormulario: respostaValidada.idFormulario,
          versaoFormulario: respostaValidada.versaoFormulario,
          snapshotFormulario: respostaValidada.snapshotFormulario,
          respostas: respostaValidada.respostas,
          status: respostaValidada.status,
          atualizadoEm: serverTimestamp(),
          concluidoEm: respostaValidada.concluidoEm ? Timestamp.fromDate(new Date(respostaValidada.concluidoEm)) : null,
        })
      } else {
        await setDoc(docRef, {
          idCliente: respostaValidada.idCliente,
          idAplicacao: respostaValidada.idAplicacao,
          idFormulario: respostaValidada.idFormulario,
          versaoFormulario: respostaValidada.versaoFormulario,
          snapshotFormulario: respostaValidada.snapshotFormulario,
          respostas: respostaValidada.respostas,
          status: respostaValidada.status,
          criadoEm: serverTimestamp(),
          atualizadoEm: serverTimestamp(),
          concluidoEm: respostaValidada.concluidoEm ? Timestamp.fromDate(new Date(respostaValidada.concluidoEm)) : null,
        })
      }

      return respostaValidada
    } catch (error) {
      console.error('Erro ao salvar resposta de briefing:', error)
      throw error
    }
  },

  async concluir(resposta: RespostaBriefing): Promise<RespostaBriefing> {
    const respostaAtualizada: RespostaBriefing = {
      ...resposta,
      status: 'concluido',
      atualizadoEm: new Date().toISOString(),
      concluidoEm: resposta.concluidoEm ?? new Date().toISOString(),
    }

    return this.salvar(respostaAtualizada)
  },
}

export type FirestoreRespostaRepository = typeof firestoreRespostaRepository