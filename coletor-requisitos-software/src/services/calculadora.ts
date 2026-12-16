import type { CalculadoraInputs, CalculadoraResultado, CotacaoPTAX } from '@/types/calculadora'
import { TECNOLOGIAS, COMPLEXIDADES, PERCENTUAIS_MANUTENCAO } from '@/types/calculadora'

export function calcularPreco(inputs: CalculadoraInputs): CalculadoraResultado {
  const tecnologia = TECNOLOGIAS.find(t => t.id === inputs.tecnologia)
  const complexidade = COMPLEXIDADES.find(c => c.id === inputs.complexidade)
  
  if (!tecnologia || !complexidade) {
    throw new Error('Tecnologia ou complexidade inválida')
  }

  // Calculate project duration in months
  const dataInicio = new Date(inputs.dataInicio)
  const dataFim = new Date(inputs.dataFim)
  let mesesProjeto = (dataFim.getFullYear() - dataInicio.getFullYear()) * 12 + (dataFim.getMonth() - dataInicio.getMonth()) + 1
  if (mesesProjeto < 1) mesesProjeto = 1

  const unidadesProjeto = inputs.quantidadeFuncionalidades + inputs.quantidadeEntidadesUnicas
  const horasTotais = complexidade.horasPorMes * unidadesProjeto * mesesProjeto
  const custoDesenvolvimento = horasTotais * inputs.valorHora
  
  const custoMensalHospedagemUSD = tecnologia.custoMap[inputs.complexidade] || 0
  const custoMensalHospedagem = custoMensalHospedagemUSD * inputs.cotacaoDolar
  const custoTecnologia = custoMensalHospedagem * mesesProjeto
  
  const alocacaoMeta = (inputs.metaFaturamento / inputs.periodoMeta) * mesesProjeto
  const precoTotal = custoDesenvolvimento + custoTecnologia + alocacaoMeta

  const percentual = PERCENTUAIS_MANUTENCAO[inputs.complexidade] || 0
  const mensalidade = custoMensalHospedagem + (custoDesenvolvimento * percentual)

  return {
    mesesProjeto,
    horasTotais,
    custoDesenvolvimento,
    custoMensalHospedagemUSD,
    custoMensalHospedagem,
    custoTecnologia,
    alocacaoMeta,
    precoTotal,
    mensalidade,
  }
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export async function buscarCotacaoPTAX(): Promise<CotacaoPTAX> {
  const url = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/1?formato=json'
  
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`)
    }
    
    const data: unknown = await response.json()
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Resposta da API vazia')
    }
    
    const cotacao: unknown = data[0]
    if (
      typeof cotacao !== 'object' ||
      cotacao === null ||
      !('valor' in cotacao) ||
      !('data' in cotacao) ||
      typeof cotacao.data !== 'string'
    ) {
      throw new Error('Resposta da API inválida')
    }

    const valor = Number(cotacao.valor)
    if (!Number.isFinite(valor) || valor <= 0) {
      throw new Error('Valor de cotação inválido')
    }

    return {
      valor,
      data: cotacao.data,
      origem: 'ptax'
    }
  } catch (error) {
    console.error('Erro ao buscar cotação PTAX:', error)
    throw error
  }
}