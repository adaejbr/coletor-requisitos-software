import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  serverTimestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { firebaseDb } from '../config/firebase'
import type { FormularioBriefing } from '../types/briefing'
import { validarFormularioBriefing } from '../utils/validators'

const COLLECTION_FORMULARIOS = 'formularios'

function getDb(): Firestore {
  return firebaseDb
}

function formularioFromDoc(doc: DocumentData): FormularioBriefing {
  const data = doc.data()
  return {
    id: doc.id,
    nome: data.nome,
    descricao: data.descricao,
    ativo: data.ativo ?? true,
    versao: data.versao ?? 1,
    secoes: data.secoes ?? [],
    criadoEm: data.criadoEm?.toDate?.()?.toISOString() ?? data.criadoEm ?? new Date().toISOString(),
    atualizadoEm: data.atualizadoEm?.toDate?.()?.toISOString() ?? data.atualizadoEm ?? new Date().toISOString(),
    sharedWith: [...data.sharedWith ?? []],
    ownerId: data.ownerId ?? '',
  }
}

export const firestoreFormularioRepository = {
  async listar(userId: string): Promise<FormularioBriefing[]> {
    try {
      const db = getDb()
      const snapshot = await getDocs(collection(db, COLLECTION_FORMULARIOS))
      return snapshot.docs.map((doc) => validarFormularioBriefing(formularioFromDoc(doc))).filter(form => form.ownerId === userId || form.sharedWith.includes(userId))
    } catch (error) {
      console.error('Erro ao listar formulários de briefing:', error)
      throw error
    }
  },

  async buscarPorId(id: string): Promise<FormularioBriefing | null> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_FORMULARIOS, id)
      const docSnap = await getDoc(docRef)
      if (!docSnap.exists()) return null
      return validarFormularioBriefing(formularioFromDoc(docSnap))
    } catch (error) {
      console.error('Erro ao buscar formulário de briefing:', error)
      throw error
    }
  },

  async salvar(formulario: FormularioBriefing): Promise<FormularioBriefing> {
    try {
      const formValidado = validarFormularioBriefing(formulario)
      const db = getDb()
      const docRef = doc(db, COLLECTION_FORMULARIOS, formValidado.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        await updateDoc(docRef, {
          nome: formValidado.nome,
          descricao: formValidado.descricao,
          ativo: formValidado.ativo,
          versao: formValidado.versao,
          secoes: formValidado.secoes,
          atualizadoEm: serverTimestamp(),
        })
      } else {
        await setDoc(docRef, {
          nome: formValidado.nome,
          descricao: formValidado.descricao,
          ativo: formValidado.ativo,
          versao: formValidado.versao,
          secoes: formValidado.secoes,
          criadoEm: serverTimestamp(),
          atualizadoEm: serverTimestamp(),
        })
      }

      return formValidado
    } catch (error) {
      console.error('Erro ao salvar formulário de briefing:', error)
      throw error
    }
  },

  async inativar(id: string): Promise<FormularioBriefing> {
    const formulario = await this.buscarPorId(id)

    if (!formulario) {
      throw new Error('Formulário de briefing não encontrado.')
    }

    return this.salvar({
      ...formulario,
      ativo: false,
      atualizadoEm: new Date().toISOString(),
    })
  },

  async reativar(id: string): Promise<FormularioBriefing> {
    const formulario = await this.buscarPorId(id)

    if (!formulario) {
      throw new Error('Formulário de briefing não encontrado.')
    }

    return this.salvar({
      ...formulario,
      ativo: true,
      atualizadoEm: new Date().toISOString(),
    })
  },
}

export type FirestoreFormularioRepository = typeof firestoreFormularioRepository