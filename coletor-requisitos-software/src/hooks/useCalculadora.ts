import { useState, useCallback } from 'react'
import { useToast } from '@/components/toast-provider/ToastProvider'
import { firestoreCalculadoraService } from '@/services/firestoreCalculadoraService'
import { firestoreClientesService } from '@/services/firestoreClientesService'
import { calcularPreco, formatCurrency, buscarCotacaoPTAX } from '@/services/calculadora'
import type { CalculadoraInputs, CalculadoraResultado, CalculoSalvo, CotacaoPTAX } from '@/types/calculadora'
import { v4 as uuidv4 } from 'uuid'

export function useCalculadora(idCliente?: string, idAplicacao?: string) {
  const { showToast } = useToast()
  const [historico, setHistorico] = useState<CalculoSalvo[]>([])
  const [calculoSelecionadoId, setCalculoSelecionadoId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [salvandoSelecao, setSalvandoSelecao] = useState(false)
  const [calculando, setCalculando] = useState(false)
  const [cotacao, setCotacao] = useState<CotacaoPTAX | null>(null)
  const [cotacaoLoading, setCotacaoLoading] = useState(false)

  const carregarHistorico = useCallback(async () => {
    if (!idCliente || !idAplicacao) {
      setHistorico([])
      setCalculoSelecionadoId(null)
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const [dados, aplicacao] = await Promise.all([
        firestoreCalculadoraService.listarPorAplicacao(idCliente, idAplicacao),
        firestoreClientesService.buscarAplicacao(idCliente, idAplicacao),
      ])
      if (!aplicacao) {
        throw new Error('Aplicação não encontrada.')
      }

      setHistorico(dados)
      setCalculoSelecionadoId(aplicacao.calculoSelecionadoId ?? null)
    } catch (error) {
      console.error(error)
      showToast('Não foi possível carregar o histórico de cálculos.')
    } finally {
      setLoading(false)
    }
  }, [idCliente, idAplicacao, showToast])

  const selecionarCalculoParaPdf = useCallback(async (calculoId: string | null) => {
    if (!idCliente || !idAplicacao) {
      showToast('Cliente e aplicação são necessários para selecionar o cálculo.')
      return
    }

    if (calculoId && !historico.some((calculo) => calculo.id === calculoId)) {
      showToast('O cálculo selecionado não pertence a esta aplicação.')
      return
    }

    setSalvandoSelecao(true)
    try {
      await firestoreClientesService.atualizarAplicacao(idCliente, idAplicacao, {
        calculoSelecionadoId: calculoId,
      })
      setCalculoSelecionadoId(calculoId)
      showToast(calculoId ? 'Cálculo selecionado para o PDF.' : 'Cálculo removido da seleção do PDF.')
    } catch (error) {
      console.error(error)
      showToast('Não foi possível atualizar o cálculo selecionado para o PDF.')
    } finally {
      setSalvandoSelecao(false)
    }
  }, [historico, idCliente, idAplicacao, showToast])

  const buscarCotacao = useCallback(async (): Promise<CotacaoPTAX | null> => {
    setCotacaoLoading(true)
    try {
      const cotacaoPTAX = await buscarCotacaoPTAX()
      setCotacao(cotacaoPTAX)
      showToast(`Cotação PTAX obtida: ${formatCurrency(cotacaoPTAX.valor)} (${cotacaoPTAX.data})`)
      return cotacaoPTAX
    } catch (error) {
      console.error(error)
      showToast('Não foi possível obter a cotação PTAX automática. Insira manualmente.')
      setCotacao(null)
      return null
    } finally {
      setCotacaoLoading(false)
    }
  }, [showToast])

  const calcular = useCallback(async (inputs: CalculadoraInputs): Promise<CalculadoraResultado | null> => {
    setCalculando(true)
    try {
      const resultado = calcularPreco(inputs)
      return resultado
    } catch (error) {
      console.error(error)
      showToast('Erro ao calcular o preço.')
      return null
    } finally {
      setCalculando(false)
    }
  }, [showToast])

  const salvarCalculo = useCallback(async (
    inputs: CalculadoraInputs, 
    resultado: CalculadoraResultado,
    cotacaoUsada: CotacaoPTAX
  ) => {
    try {
      if (!idCliente || !idAplicacao) {
        throw new Error('Cliente e aplicação são necessários para salvar o cálculo.')
      }

      const calculo: CalculoSalvo = {
        id: uuidv4(),
        idCliente,
        idAplicacao,
        inputs,
        resultado,
        cotacao: cotacaoUsada,
        criadoEm: new Date().toISOString(),
      }

      await firestoreCalculadoraService.salvar(calculo)
      setHistorico(prev => [calculo, ...prev])
      showToast('Cálculo salvo com sucesso.')
      return calculo
    } catch (error) {
      console.error(error)
      showToast('Não foi possível salvar o cálculo.')
      return null
    }
  }, [idCliente, idAplicacao, showToast])

  const removerCalculo = useCallback(async (id: string) => {
    if (!idCliente || !idAplicacao) {
      showToast('Cliente e aplicação são necessários para remover o cálculo.')
      return
    }

    const confirmar = window.confirm('Deseja remover este cálculo do histórico?')
    if (!confirmar) return

    const eraSelecionado = calculoSelecionadoId === id
    let selecaoLimpa = false
    try {
      if (eraSelecionado) {
        await firestoreClientesService.atualizarAplicacao(idCliente, idAplicacao, {
          calculoSelecionadoId: null,
        })
        setCalculoSelecionadoId(null)
        selecaoLimpa = true
      }

      await firestoreCalculadoraService.remover(idCliente, id)
      setHistorico(prev => prev.filter(c => c.id !== id))
      showToast('Cálculo removido.')
    } catch (error) {
      console.error(error)
      if (selecaoLimpa) {
        try {
          await firestoreClientesService.atualizarAplicacao(idCliente, idAplicacao, {
            calculoSelecionadoId: id,
          })
          setCalculoSelecionadoId(id)
        } catch (erroRestauracao) {
          console.error('Não foi possível restaurar a seleção do cálculo:', erroRestauracao)
          showToast('Não foi possível remover o cálculo nem restaurar sua seleção para o PDF.')
          return
        }
      }
      showToast('Não foi possível remover o cálculo.')
    }
  }, [calculoSelecionadoId, idAplicacao, idCliente, showToast])

  return {
    historico,
    calculoSelecionadoId,
    loading,
    salvandoSelecao,
    calculando,
    cotacao,
    cotacaoLoading,
    carregarHistorico,
    selecionarCalculoParaPdf,
    buscarCotacao,
    calcular,
    salvarCalculo,
    removerCalculo,
    setCotacao,
  }
}