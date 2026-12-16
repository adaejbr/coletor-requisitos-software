import { useState, useCallback } from 'react'
import { useToast } from '@/components/toast-provider/ToastProvider'
import { firestoreCalculadoraService } from '@/services/firestoreCalculadoraService'
import { calcularPreco, formatCurrency, buscarCotacaoPTAX } from '@/services/calculadora'
import type { CalculadoraInputs, CalculadoraResultado, CalculoSalvo, CotacaoPTAX } from '@/types/calculadora'
import { v4 as uuidv4 } from 'uuid'

export function useCalculadora(idCliente?: string, idAplicacao?: string) {
  const { showToast } = useToast()
  const [historico, setHistorico] = useState<CalculoSalvo[]>([])
  const [loading, setLoading] = useState(false)
  const [calculando, setCalculando] = useState(false)
  const [cotacao, setCotacao] = useState<CotacaoPTAX | null>(null)
  const [cotacaoLoading, setCotacaoLoading] = useState(false)

  const carregarHistorico = useCallback(async () => {
    if (!idCliente || !idAplicacao) {
      setHistorico([])
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      const dados = await firestoreCalculadoraService.listarPorAplicacao(idCliente, idAplicacao)
      setHistorico(dados)
    } catch (error) {
      console.error(error)
      showToast('Não foi possível carregar o histórico de cálculos.')
    } finally {
      setLoading(false)
    }
  }, [idCliente, idAplicacao, showToast])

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
    if (!idCliente) {
      showToast('Cliente é necessário para remover o cálculo.')
      return
    }

    const confirmar = window.confirm('Deseja remover este cálculo do histórico?')
    if (!confirmar) return

    try {
      await firestoreCalculadoraService.remover(idCliente, id)
      setHistorico(prev => prev.filter(c => c.id !== id))
      showToast('Cálculo removido.')
    } catch (error) {
      console.error(error)
      showToast('Não foi possível remover o cálculo.')
    }
  }, [idCliente, showToast])

  return {
    historico,
    loading,
    calculando,
    cotacao,
    cotacaoLoading,
    carregarHistorico,
    buscarCotacao,
    calcular,
    salvarCalculo,
    removerCalculo,
    setCotacao,
  }
}