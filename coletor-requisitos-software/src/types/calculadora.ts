export type TecnologiaId = 'aws' | 'heroku' | 'github-pages'

export type ComplexidadeId = 
  | 'baixa' 
  | 'media' 
  | 'alta' 
  | 'complexa' 
  | 'absurdamente-complexa'

export interface Tecnologia {
  id: TecnologiaId
  label: string
  icone: string
  custoMap: Record<ComplexidadeId, number>
}

export interface Complexidade {
  id: ComplexidadeId
  label: string
  horasPorMes: number
}

export interface CalculadoraInputs {
  metaFaturamento: number
  periodoMeta: number
  valorHora: number
  cotacaoDolar: number
  tecnologia: TecnologiaId
  complexidade: ComplexidadeId
  dataInicio: string
  dataFim: string
  quantidadeFuncionalidades: number
  quantidadeEntidadesUnicas: number
}

export interface CalculadoraResultado {
  mesesProjeto: number
  horasTotais: number
  custoDesenvolvimento: number
  custoMensalHospedagemUSD: number
  custoMensalHospedagem: number
  custoTecnologia: number
  alocacaoMeta: number
  precoTotal: number
  mensalidade: number
}

export interface CotacaoPTAX {
  valor: number
  data: string
  origem: 'ptax' | 'manual'
}

export interface CalculoSalvo {
  id: string
  idCliente: string
  idAplicacao: string
  inputs: CalculadoraInputs
  resultado: CalculadoraResultado
  cotacao: CotacaoPTAX
  criadoEm: string
}

export const TECNOLOGIAS: Tecnologia[] = [
  { 
    id: 'aws', 
    label: 'AWS', 
    icone: 'cpu',
    custoMap: {
      'baixa': 45,
      'media': 100,
      'alta': 350,
      'complexa': 1000,
      'absurdamente-complexa': 8000
    }
  },
  { 
    id: 'heroku', 
    label: 'Heroku', 
    icone: 'cloud',
    custoMap: {
      'baixa': 6,
      'media': 19,
      'alta': 80,
      'complexa': 750,
      'absurdamente-complexa': 2500
    }
  },
  { 
    id: 'github-pages', 
    label: 'GitHub Pages', 
    icone: 'code-2',
    custoMap: {
      'baixa': 4,
      'media': 21,
      'alta': 21,
      'complexa': 21,
      'absurdamente-complexa': 0
    }
  }
]

export const COMPLEXIDADES: Complexidade[] = [
  { id: 'baixa', label: 'Baixa', horasPorMes: 4 },
  { id: 'media', label: 'Média', horasPorMes: 6 },
  { id: 'alta', label: 'Alta', horasPorMes: 8 },
  { id: 'complexa', label: 'Complexa', horasPorMes: 10 },
  { id: 'absurdamente-complexa', label: 'Absurdamente complexa', horasPorMes: 20 },
]

export const PERCENTUAIS_MANUTENCAO: Record<ComplexidadeId, number> = {
  'baixa': 0.015,
  'media': 0.025,
  'alta': 0.05,
  'complexa': 0.08,
  'absurdamente-complexa': 0.10
}