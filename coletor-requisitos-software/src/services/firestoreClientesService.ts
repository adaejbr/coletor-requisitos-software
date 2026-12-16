import {
  collection,
  doc,
  getDoc,
  getDocs,
  arrayRemove,
  arrayUnion,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  where,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { firebaseAuth, firebaseDb } from '../config/firebase'
import type { Cliente, Aplicacao, Funcionalidade } from '../types'
import { validarCliente } from '../utils/validators'
import { z } from 'zod'

const COLLECTION_CLIENTES = 'clientes'

function getDb(): Firestore {
  return firebaseDb
}

function clienteFromDoc(doc: DocumentData): Cliente {
  const data = doc.data()
  return {
    id: doc.id,
    ownerId: data.ownerId,
    nome: data.nome,
    dataUltimaAlteracao: data.dataUltimaAlteracao?.toDate() ?? new Date(),
    status: data.status,
    aplicacoes: data.aplicacoes ?? [],
    sharedWith: data.sharedWith ?? [],
  }
}

export const firestoreClientesService = {
  async listarClientes(): Promise<Cliente[]> {
    try {
      const usuarioAtual = firebaseAuth.currentUser
      if (!usuarioAtual) {
        throw new Error('É necessário entrar para listar os clientes.')
      }

      const db = getDb()
      const clientesRef = collection(db, COLLECTION_CLIENTES)
      const [proprios, compartilhados] = await Promise.all([
        getDocs(query(clientesRef, where('ownerId', '==', usuarioAtual.uid))).catch((error) => {
          console.error('Erro na consulta de clientes por ownerId:', error)
          throw error
        }),
        getDocs(query(clientesRef, where('sharedWith', 'array-contains', usuarioAtual.uid))).catch((error) => {
          console.error('Erro na consulta de clientes por sharedWith:', error)
          throw error
        }),
      ])
      const documentos = new Map([...proprios.docs, ...compartilhados.docs].map((documento) => [
        documento.id,
        documento,
      ]))
      return [...documentos.values()].map((documento) => validarCliente(clienteFromDoc(documento)))
    } catch (error) {
      console.error('Erro ao listar clientes:', error)
      throw error
    }
  },

  async buscarCliente(clienteId: string): Promise<Cliente | null> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, clienteId)
      const docSnap = await getDoc(docRef)
      if (!docSnap.exists()) return null
      return validarCliente(clienteFromDoc(docSnap))
    } catch (error) {
      console.error('Erro ao buscar cliente:', error)
      throw error
    }
  },

  async adicionarCliente(cliente: Cliente): Promise<Cliente> {
    try {
      const usuarioAtual = firebaseAuth.currentUser
      if (!usuarioAtual) {
        throw new Error('É necessário entrar para cadastrar clientes.')
      }

      const clienteValidado = validarCliente({
        ...cliente,
        ownerId: usuarioAtual.uid,
      })
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, clienteValidado.id)
      await setDoc(docRef, {
          ownerId: clienteValidado.ownerId,
        nome: clienteValidado.nome,
        dataUltimaAlteracao: serverTimestamp(),
        status: clienteValidado.status,
        aplicacoes: clienteValidado.aplicacoes,
          sharedWith: clienteValidado.sharedWith,
      })
      return clienteValidado
    } catch (error) {
      console.error('Erro ao adicionar cliente:', error)
      throw error
    }
  },

  async atualizarCliente(clienteId: string, clienteAtualizado: Partial<Cliente>): Promise<Cliente> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, clienteId)
      const docSnap = await getDoc(docRef)
      if (!docSnap.exists()) {
        throw new Error('Cliente não encontrado.')
      }

      const clienteAtual = clienteFromDoc(docSnap)
      const usuarioAtual = firebaseAuth.currentUser
      if (!usuarioAtual) {
        throw new Error('É necessário entrar para atualizar clientes.')
      }

      const clienteValidado = validarCliente({
        ...clienteAtual,
        ...clienteAtualizado,
        ownerId: clienteAtual.ownerId,
        sharedWith: clienteAtual.ownerId === usuarioAtual.uid
          ? clienteAtualizado.sharedWith ?? clienteAtual.sharedWith
          : clienteAtual.sharedWith,
        dataUltimaAlteracao: clienteAtualizado.dataUltimaAlteracao ?? new Date(),
      })

      await updateDoc(docRef, {
          ownerId: clienteValidado.ownerId,
        nome: clienteValidado.nome,
        dataUltimaAlteracao: serverTimestamp(),
        status: clienteValidado.status,
        aplicacoes: clienteValidado.aplicacoes,
          sharedWith: clienteValidado.sharedWith,
      })

      return clienteValidado
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error)
      throw error
    }
  },

  async adicionarUsuarioCompartilhado(clienteId: string, userId: string): Promise<void> {
    try {
      const usuarioAtual = firebaseAuth.currentUser
      if (!usuarioAtual) {
        throw new Error('É necessário entrar para compartilhar o cliente.')
      }

      const uid = z.string().trim().min(1, 'Informe o UID do usuário.').parse(userId)
      const docRef = doc(getDb(), COLLECTION_CLIENTES, clienteId)
      const docSnap = await getDoc(docRef)

      if (!docSnap.exists()) {
        throw new Error('Cliente não encontrado.')
      }

      if (docSnap.data().ownerId !== usuarioAtual.uid) {
        throw new Error('Somente o proprietário pode compartilhar este cliente.')
      }

      if (uid === usuarioAtual.uid) {
        throw new Error('O proprietário já tem acesso a este cliente.')
      }

      await updateDoc(docRef, {
        sharedWith: arrayUnion(uid),
        dataUltimaAlteracao: serverTimestamp(),
      })
    } catch (error) {
      console.error('Erro ao compartilhar cliente:', error)
      throw error
    }
  },

  async removerUsuarioCompartilhado(clienteId: string, userId: string): Promise<void> {
    try {
      const usuarioAtual = firebaseAuth.currentUser
      if (!usuarioAtual) {
        throw new Error('É necessário entrar para alterar o compartilhamento.')
      }

      const uid = z.string().trim().min(1, 'Informe o UID do usuário.').parse(userId)
      const docRef = doc(getDb(), COLLECTION_CLIENTES, clienteId)
      const docSnap = await getDoc(docRef)

      if (!docSnap.exists()) {
        throw new Error('Cliente não encontrado.')
      }

      if (docSnap.data().ownerId !== usuarioAtual.uid) {
        throw new Error('Somente o proprietário pode alterar o compartilhamento deste cliente.')
      }

      await updateDoc(docRef, {
        sharedWith: arrayRemove(uid),
        dataUltimaAlteracao: serverTimestamp(),
      })
    } catch (error) {
      console.error('Erro ao remover acesso ao cliente:', error)
      throw error
    }
  },

  async removerCliente(clienteId: string): Promise<void> {
    try {
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, clienteId)
      await deleteDoc(docRef)
    } catch (error) {
      console.error('Erro ao remover cliente:', error)
      throw error
    }
  },

  async buscarAplicacao(clienteId: string, aplicacaoId: string): Promise<Aplicacao | null> {
    const cliente = await this.buscarCliente(clienteId)
    return cliente?.aplicacoes.find((aplicacao) => aplicacao.id === aplicacaoId) ?? null
  },

  async adicionarAplicacao(clienteId: string, aplicacao: Aplicacao): Promise<Aplicacao> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const novaAplicacao = z.object({
        id: z.string().min(1),
        ownerId: z.string().default(cliente.ownerId),
        nome: z.string().min(1),
        funcionalidades: z.array(z.any()).default([]),
        sharedWith: z.array(z.string()).default(cliente.sharedWith),
      }).parse(aplicacao)

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: [...cliente.aplicacoes, novaAplicacao],
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
      return novaAplicacao
    } catch (error) {
      console.error('Erro ao adicionar aplicação:', error)
      throw error
    }
  },

  async atualizarAplicacao(
    clienteId: string,
    aplicacaoId: string,
    aplicacaoAtualizada: Partial<Aplicacao>,
  ): Promise<Aplicacao> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const indice = cliente.aplicacoes.findIndex((aplicacao) => aplicacao.id === aplicacaoId)
      if (indice === -1) {
        throw new Error('Aplicação não encontrada.')
      }

      const aplicacaoExistente = cliente.aplicacoes[indice]
      const aplicacaoValidada = {
        ...aplicacaoExistente,
        ...aplicacaoAtualizada,
      }

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: cliente.aplicacoes.map((aplicacao) =>
          aplicacao.id === aplicacaoId ? aplicacaoValidada : aplicacao,
        ),
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
      return aplicacaoValidada
    } catch (error) {
      console.error('Erro ao atualizar aplicação:', error)
      throw error
    }
  },

  async removerAplicacao(clienteId: string, aplicacaoId: string): Promise<void> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: cliente.aplicacoes.filter((aplicacao) => aplicacao.id !== aplicacaoId),
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
    } catch (error) {
      console.error('Erro ao remover aplicação:', error)
      throw error
    }
  },

  async buscarFuncionalidade(
    clienteId: string,
    aplicacaoId: string,
    funcionalidadeId: string,
  ): Promise<Funcionalidade | null> {
    const aplicacao = await this.buscarAplicacao(clienteId, aplicacaoId)
    return aplicacao?.funcionalidades.find((funcionalidade) => funcionalidade.id === funcionalidadeId) ?? null
  },

  async adicionarFuncionalidade(
    clienteId: string,
    aplicacaoId: string,
    funcionalidade: Funcionalidade,
  ): Promise<Funcionalidade> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const aplicacao = cliente.aplicacoes.find((item) => item.id === aplicacaoId)
      if (!aplicacao) {
        throw new Error('Aplicação não encontrada.')
      }

      const funcionalidadeValida = z.object({
        id: z.string().min(1),
        ownerId: z.string().default(cliente.ownerId),
        nome: z.string().min(1),
        descricao: z.string().min(1),
        pontosImportantes: z.string().min(1),
        usuarios: z.array(z.any()).default([]),
        entidades: z.array(z.any()).default([]),
        sharedWith: z.array(z.string()).default(cliente.sharedWith),
      }).parse(funcionalidade)

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: cliente.aplicacoes.map((item) =>
          item.id === aplicacaoId
            ? { ...item, funcionalidades: [...item.funcionalidades, funcionalidadeValida] }
            : item,
        ),
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
      return funcionalidadeValida
    } catch (error) {
      console.error('Erro ao adicionar funcionalidade:', error)
      throw error
    }
  },

  async atualizarFuncionalidade(
    clienteId: string,
    aplicacaoId: string,
    funcionalidadeId: string,
    funcionalidadeAtualizada: Partial<Funcionalidade>,
  ): Promise<Funcionalidade> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const aplicacao = cliente.aplicacoes.find((item) => item.id === aplicacaoId)
      if (!aplicacao) {
        throw new Error('Aplicação não encontrada.')
      }

      const indice = aplicacao.funcionalidades.findIndex((funcionalidade) => funcionalidade.id === funcionalidadeId)
      if (indice === -1) {
        throw new Error('Funcionalidade não encontrada.')
      }

      const funcionalidadeExistente = aplicacao.funcionalidades[indice]
      const funcionalidadeValidada = {
        ...funcionalidadeExistente,
        ...funcionalidadeAtualizada,
      }

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: cliente.aplicacoes.map((item) =>
          item.id === aplicacaoId
            ? {
                ...item,
                funcionalidades: item.funcionalidades.map((funcionalidade) =>
                  funcionalidade.id === funcionalidadeId ? funcionalidadeValidada : funcionalidade,
                ),
              }
            : item,
        ),
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
      return funcionalidadeValidada
    } catch (error) {
      console.error('Erro ao atualizar funcionalidade:', error)
      throw error
    }
  },

  async removerFuncionalidade(
    clienteId: string,
    aplicacaoId: string,
    funcionalidadeId: string,
  ): Promise<void> {
    try {
      const cliente = await this.buscarCliente(clienteId)
      if (!cliente) {
        throw new Error('Cliente não encontrado.')
      }

      const clienteAtualizado = {
        ...cliente,
        aplicacoes: cliente.aplicacoes.map((aplicacao) =>
          aplicacao.id === aplicacaoId
            ? {
                ...aplicacao,
                funcionalidades: aplicacao.funcionalidades.filter(
                  (funcionalidade) => funcionalidade.id !== funcionalidadeId,
                ),
              }
            : aplicacao,
        ),
      }

      await this.atualizarCliente(clienteId, clienteAtualizado)
    } catch (error) {
      console.error('Erro ao remover funcionalidade:', error)
      throw error
    }
  },
}

export type FirestoreClientesService = typeof firestoreClientesService