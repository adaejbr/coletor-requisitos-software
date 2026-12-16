import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import type { FormularioBriefing } from '../types/briefing'
import { firestoreFormularioRepository } from '../services/firestoreFormularioRepository'

export function useBriefingForms() {
  const { user, loading: authLoading } = useAuth()
  const [formularios, setFormularios] = useState<FormularioBriefing[]>([])
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (authLoading) return

    if (!user) {
      setFormularios([])
      setLoadedUserId(null)
      setError(null)
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const dados = await firestoreFormularioRepository.listar(user.uid)
      setFormularios(dados)
    } catch (err) {
      const mensagem = err instanceof Error ? err.message : 'Erro ao carregar formulários de briefing.'
      setError(mensagem)
      setFormularios([])
    } finally {
      setLoadedUserId(user.uid)
      setLoading(false)
    }
  }, [authLoading, user])

  const salvarFormulario = useCallback(async (formulario: FormularioBriefing) => {
    if (!user) {
      throw new Error('É necessário entrar para salvar formulários de briefing.')
    }

    const saved = await firestoreFormularioRepository.salvar(formulario, user.uid)
    setFormularios((prev) => {
      const index = prev.findIndex((item) => item.id === saved.id)

      if (index === -1) {
        return [...prev, saved]
      }

      return prev.map((item) => (item.id === saved.id ? saved : item))
    })

    return saved
  }, [user])

  const inativarFormulario = useCallback(async (id: string) => {
    if (!user) {
      throw new Error('É necessário entrar para alterar formulários de briefing.')
    }

    const updated = await firestoreFormularioRepository.inativar(id, user.uid)
    setFormularios((prev) => prev.map((item) => (item.id === id ? updated : item)))
    return updated
  }, [user])

  const reativarFormulario = useCallback(async (id: string) => {
    if (!user) {
      throw new Error('É necessário entrar para alterar formulários de briefing.')
    }

    const updated = await firestoreFormularioRepository.reativar(id, user.uid)
    setFormularios((prev) => prev.map((item) => (item.id === id ? updated : item)))
    return updated
  }, [user])

    // Initial load
  useEffect(() => {
    let mounted = true

    if (authLoading || !user) {
      return () => {
        mounted = false
      }
    }

    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        const dados = await firestoreFormularioRepository.listar(user.uid)
        if (mounted) {
          setFormularios(dados)
        }
      } catch (err) {
        if (mounted) {
          const mensagem = err instanceof Error ? err.message : 'Erro ao carregar formulários de briefing.'
          setError(mensagem)
          setFormularios([])
        }
      } finally {
        if (mounted) {
          setLoadedUserId(user.uid)
          setLoading(false)
        }
      }
    }

    loadData()
    return () => {
      mounted = false
    }
  }, [authLoading, user])

  return {
    formularios: user && loadedUserId === user.uid ? formularios : [],
    loading: authLoading || (user ? loading || loadedUserId !== user.uid : false),
    error: user && loadedUserId === user.uid ? error : null,
    refresh,
    salvarFormulario,
    inativarFormulario,
    reativarFormulario,
  }
}
