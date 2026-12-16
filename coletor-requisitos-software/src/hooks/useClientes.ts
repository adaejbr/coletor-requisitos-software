import { useCallback, useEffect, useState } from 'react'
import { firestoreClientesService } from '../services/firestoreClientesService'
import type { Cliente, Aplicacao, Funcionalidade } from '../types'

export function useClientes() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const dados = await firestoreClientesService.listarClientes()
      setClientes(dados)
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : 'Erro ao carregar clientes.'
      setError(mensagem)
      setClientes([])
    } finally {
      setLoading(false)
    }
  }, [])

  const buscarCliente = useCallback(async (clienteId: string) => {
    try {
      return await firestoreClientesService.buscarCliente(clienteId)
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : 'Erro ao buscar cliente.'
      setError(mensagem)
      return null
    }
  }, [])

  const adicionarCliente = useCallback(async (cliente: Cliente) => {
    const saved = await firestoreClientesService.adicionarCliente(cliente)
    setClientes((prev) => [...prev, saved])
    return saved
  }, [])

  const atualizarCliente = useCallback(async (clienteId: string, clienteAtualizado: Partial<Cliente>) => {
    const saved = await firestoreClientesService.atualizarCliente(clienteId, clienteAtualizado)
    setClientes((prev) => prev.map((item) => (item.id === clienteId ? saved : item)))
    return saved
  }, [])

  const adicionarUsuarioCompartilhado = useCallback(async (clienteId: string, userId: string) => {
    await firestoreClientesService.adicionarUsuarioCompartilhado(clienteId, userId)
  }, [])

  const removerUsuarioCompartilhado = useCallback(async (clienteId: string, userId: string) => {
    await firestoreClientesService.removerUsuarioCompartilhado(clienteId, userId)
  }, [])

  const removerCliente = useCallback(async (clienteId: string) => {
    await firestoreClientesService.removerCliente(clienteId)
    setClientes((prev) => prev.filter((item) => item.id !== clienteId))
  }, [])

  // Aplicações
  const buscarAplicacao = useCallback(async (clienteId: string, aplicacaoId: string) => {
    try {
      return await firestoreClientesService.buscarAplicacao(clienteId, aplicacaoId)
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : 'Erro ao buscar aplicação.'
      setError(mensagem)
      return null
    }
  }, [])

  const adicionarAplicacao = useCallback(async (clienteId: string, aplicacao: Aplicacao) => {
    const saved = await firestoreClientesService.adicionarAplicacao(clienteId, aplicacao)
    await refresh()
    return saved
  }, [refresh])

  const atualizarAplicacao = useCallback(async (clienteId: string, aplicacaoId: string, aplicacaoAtualizada: Partial<Aplicacao>) => {
    const saved = await firestoreClientesService.atualizarAplicacao(clienteId, aplicacaoId, aplicacaoAtualizada)
    await refresh()
    return saved
  }, [refresh])

  const removerAplicacao = useCallback(async (clienteId: string, aplicacaoId: string) => {
    await firestoreClientesService.removerAplicacao(clienteId, aplicacaoId)
    await refresh()
  }, [refresh])

  // Funcionalidades
  const buscarFuncionalidade = useCallback(async (clienteId: string, aplicacaoId: string, funcionalidadeId: string) => {
    try {
      return await firestoreClientesService.buscarFuncionalidade(clienteId, aplicacaoId, funcionalidadeId)
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : 'Erro ao buscar funcionalidade.'
      setError(mensagem)
      return null
    }
  }, [])

  const adicionarFuncionalidade = useCallback(async (clienteId: string, aplicacaoId: string, funcionalidade: Funcionalidade) => {
    const saved = await firestoreClientesService.adicionarFuncionalidade(clienteId, aplicacaoId, funcionalidade)
    await refresh()
    return saved
  }, [refresh])

  const atualizarFuncionalidade = useCallback(async (
    clienteId: string,
    aplicacaoId: string,
    funcionalidadeId: string,
    funcionalidadeAtualizada: Partial<Funcionalidade>
  ) => {
    const saved = await firestoreClientesService.atualizarFuncionalidade(clienteId, aplicacaoId, funcionalidadeId, funcionalidadeAtualizada)
    await refresh()
    return saved
  }, [refresh])

  const removerFuncionalidade = useCallback(async (clienteId: string, aplicacaoId: string, funcionalidadeId: string) => {
    await firestoreClientesService.removerFuncionalidade(clienteId, aplicacaoId, funcionalidadeId)
    await refresh()
  }, [refresh])

    // Initial load
  useEffect(() => {
      let mounted = true
      const loadData = async () => {
        try {
          if (mounted) setLoading(true)
          setError(null)
          const dados = await firestoreClientesService.listarClientes()
          if (mounted) {
            setClientes(dados)
          }
        } catch (err) {
          if (mounted) {
            const mensagem = err instanceof Error ? err.message : 'Erro ao carregar clientes.'
            setError(mensagem)
            setClientes([])
          }
        } finally {
          if (mounted) {
            setLoading(false)
          }
        }
      }
      loadData()
      return () => { mounted = false }
    }, [])

  return {
    clientes,
    loading,
    error,
    refresh,
    buscarCliente,
    adicionarCliente,
    atualizarCliente,
    adicionarUsuarioCompartilhado,
    removerUsuarioCompartilhado,
    removerCliente,
    // Aplicações
    buscarAplicacao,
    adicionarAplicacao,
    atualizarAplicacao,
    removerAplicacao,
    // Funcionalidades
    buscarFuncionalidade,
    adicionarFuncionalidade,
    atualizarFuncionalidade,
    removerFuncionalidade,
  }
}