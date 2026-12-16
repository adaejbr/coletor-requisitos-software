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
      if (!userId.trim()) {
        throw new Error('É necessário entrar para listar formulários de briefing.')
      }

      const db = getDb()
      const snapshot = await getDocs(collection(db, COLLECTION_FORMULARIOS))
      return snapshot.docs.map((doc) => validarFormularioBriefing(formularioFromDoc(doc)))
    } catch (error) {
      console.error('Erro ao listar formulários de briefing:', error)
      throw error
    }
  },

  async buscarPorId(id: string, userId: string): Promise<FormularioBriefing | null> {
    try {
      if (!userId.trim()) {
        throw new Error('É necessário entrar para buscar formulários de briefing.')
      }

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

  async salvar(formulario: FormularioBriefing, userId: string): Promise<FormularioBriefing> {
    try {
      if (!userId.trim()) {
        throw new Error('É necessário entrar para salvar formulários de briefing.')
      }

      const formValidado = validarFormularioBriefing(formulario)
      const db = getDb()
      const docRef = doc(db, COLLECTION_FORMULARIOS, formValidado.id)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        const formularioAtual = validarFormularioBriefing(formularioFromDoc(docSnap))
        if (formularioAtual.ownerId !== userId) {
          throw new Error('Somente o proprietário pode editar este formulário.')
        }

        await updateDoc(docRef, {
          nome: formValidado.nome,
          descricao: formValidado.descricao,
          ativo: formValidado.ativo,
          versao: formValidado.versao,
          secoes: formValidado.secoes,
          atualizadoEm: serverTimestamp(),
        })

        return {
          ...formValidado,
          ownerId: formularioAtual.ownerId,
          sharedWith: formularioAtual.sharedWith,
        }
      } else {
        const formularioNovo = {
          ...formValidado,
          ownerId: userId,
          sharedWith: [],
        }

        await setDoc(docRef, {
          nome: formularioNovo.nome,
          descricao: formularioNovo.descricao,
          ativo: formularioNovo.ativo,
          versao: formularioNovo.versao,
          secoes: formularioNovo.secoes,
          ownerId: formularioNovo.ownerId,
          sharedWith: formularioNovo.sharedWith,
          criadoEm: serverTimestamp(),
          atualizadoEm: serverTimestamp(),
        })

        return formularioNovo
      }
    } catch (error) {
      console.error('Erro ao salvar formulário de briefing:', error)
      throw error
    }
  },

  async inativar(id: string, userId: string): Promise<FormularioBriefing> {
    const formulario = await this.buscarPorId(id, userId)

    if (!formulario) {
      throw new Error('Formulário de briefing não encontrado.')
    }

    return this.salvar({
      ...formulario,
      ativo: false,
      atualizadoEm: new Date().toISOString(),
    }, userId)
  },

  async reativar(id: string, userId: string): Promise<FormularioBriefing> {
    const formulario = await this.buscarPorId(id, userId)

    if (!formulario) {
      throw new Error('Formulário de briefing não encontrado.')
    }

    return this.salvar({
      ...formulario,
      ativo: true,
      atualizadoEm: new Date().toISOString(),
    }, userId)
  },
}

export type FirestoreFormularioRepository = typeof firestoreFormularioRepository