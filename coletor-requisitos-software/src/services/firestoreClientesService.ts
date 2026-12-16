import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import { firebaseDb } from '../config/firebase'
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
    nome: data.nome,
    dataUltimaAlteracao: data.dataUltimaAlteracao?.toDate() ?? new Date(),
    status: data.status,
    aplicacoes: data.aplicacoes ?? [],
  }
}

export const firestoreClientesService = {
  async listarClientes(): Promise<Cliente[]> {
    try {
      const db = getDb()
      const snapshot = await getDocs(collection(db, COLLECTION_CLIENTES))
      return snapshot.docs.map((doc) => validarCliente(clienteFromDoc(doc)))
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
      const clienteValidado = validarCliente(cliente)
      const db = getDb()
      const docRef = doc(db, COLLECTION_CLIENTES, clienteValidado.id)
      await setDoc(docRef, {
        nome: clienteValidado.nome,
        dataUltimaAlteracao: serverTimestamp(),
        status: clienteValidado.status,
        aplicacoes: clienteValidado.aplicacoes,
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
      const clienteValidado = validarCliente({
        ...clienteAtual,
        ...clienteAtualizado,
        dataUltimaAlteracao: clienteAtualizado.dataUltimaAlteracao ?? new Date(),
      })

      await updateDoc(docRef, {
        nome: clienteValidado.nome,
        dataUltimaAlteracao: serverTimestamp(),
        status: clienteValidado.status,
        aplicacoes: clienteValidado.aplicacoes,
      })

      return clienteValidado
    } catch (error) {
      console.error('Erro ao atualizar cliente:', error)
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
        nome: z.string().min(1),
        funcionalidades: z.array(z.any()).default([]),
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
        nome: z.string().min(1),
        descricao: z.string().min(1),
        pontosImportantes: z.string().min(1),
        usuarios: z.array(z.any()).default([]),
        entidades: z.array(z.any()).default([]),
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