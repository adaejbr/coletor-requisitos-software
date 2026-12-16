export const CLIENTE_STATUS = ['em negociacao', 'em andamento', 'projeto entregue', 'cancelado'] as const

export type ClienteStatus = (typeof CLIENTE_STATUS)[number]

export interface Usuario {
  id: string
  nome: string
  acoes: string[]
}

export interface RelacionamentoEntidade {
  entidadeOrigemId: string
  entidadeOrigem?: string
  entidadeDestinoId: string
  entidadeDestino?: string
}

export interface Entidade {
  id: string
  nome: string
  campos: string[]
  relacionamentos: RelacionamentoEntidade[]
}

export interface Funcionalidade {
  id: string
  ownerId: string
  nome: string
  descricao: string
  pontosImportantes: string
  usuarios: Usuario[]
  entidades: Entidade[]
  sharedWith: string[]
}

export interface Aplicacao {
  id: string
  ownerId: string
  nome: string
  funcionalidades: Funcionalidade[]
  sharedWith: string[]
  calculoSelecionadoId?: string | null
}

export interface Cliente {
  id: string
  ownerId: string
  nome: string
  dataUltimaAlteracao: Date
  status: ClienteStatus
  aplicacoes: Aplicacao[]
  sharedWith: string[]
}

export * from './briefing'