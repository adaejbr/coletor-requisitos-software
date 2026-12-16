/* eslint-disable react-refresh/only-export-components */
import { Document, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer'
import { firestoreClientesService } from './firestoreClientesService'
import type { Cliente, Funcionalidade } from '../types'
import type { PerguntaBriefing, RespostaBriefing } from '../types/briefing'
import { firestoreRespostaRepository } from './firestoreRespostaRepository'
import { firestoreCalculadoraService } from './firestoreCalculadoraService'
import { COMPLEXIDADES, TECNOLOGIAS, type CalculoSalvo } from '../types/calculadora'
import { formatCurrency } from './calculadora'

export interface AplicacaoExportPayload {
  cliente: {
    id: string
    nome: string
    status: string
    dataUltimaAlteracao: string
  }
  aplicacao: {
    id: string
    nome: string
    funcionalidades: Array<{
      id: string
      nome: string
      descricao: string
      pontosImportantes: string
      usuarios: Array<{ nome: string; acoes: string[] }>
      entidades: Array<{
        nome: string
        campos: string[]
        relacionamentos: Array<{ entidadeOrigemId: string; entidadeDestinoId: string }>
      }>
    }>
  }
  respostasBriefing: RespostaBriefing[]
}

const formatarData = (valor: Date | string | undefined): string => {
  if (!valor) return ''

  const data = valor instanceof Date ? valor : new Date(valor)
  if (Number.isNaN(data.getTime())) {
    return ''
  }

  return data.toISOString()
}

const normalizarTextos = (valor: string | undefined): string => valor?.trim() ?? ''

const formatarDataCurta = (valor: string): string => {
  const data = new Date(`${valor}T00:00:00`)
  return Number.isNaN(data.getTime())
    ? valor
    : new Intl.DateTimeFormat('pt-BR').format(data)
}

const formatarUSD = (valor: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(valor)

const timestampResposta = (valor: string | undefined): number => {
  if (!valor) return 0
  const timestamp = new Date(valor).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

const listarRespostasConcluidasMaisRecentes = async (
  clienteId: string,
  aplicacaoId: string,
): Promise<RespostaBriefing[]> => {
  const respostas = await firestoreRespostaRepository.listarPorAplicacao(clienteId, aplicacaoId)
  const concluidasMaisRecentes = respostas
    .filter((resposta) => resposta.status === 'concluido')
    .sort(
      (a, b) =>
        timestampResposta(b.concluidoEm ?? b.atualizadoEm) -
          timestampResposta(a.concluidoEm ?? a.atualizadoEm) ||
        timestampResposta(b.atualizadoEm) - timestampResposta(a.atualizadoEm),
    )
  const respostasPorFormulario = new Map<string, RespostaBriefing>()

  concluidasMaisRecentes.forEach((resposta) => {
    if (!respostasPorFormulario.has(resposta.idFormulario)) {
      respostasPorFormulario.set(resposta.idFormulario, resposta)
    }
  })

  return [...respostasPorFormulario.values()]
}

const formatarValorResposta = (valor: unknown, pergunta?: PerguntaBriefing): string => {
  if (valor === null || typeof valor === 'undefined' || valor === '') {
    return 'Sem resposta'
  }

  const formatarItem = (item: unknown): string => {
    if (typeof item === 'boolean') return item ? 'Sim' : 'Não'
    if (typeof item === 'string' || typeof item === 'number') {
      return pergunta?.opcoes?.find((opcao) => opcao.valor === String(item))?.label ?? String(item)
    }
    return JSON.stringify(item)
  }

  return Array.isArray(valor) ? valor.map(formatarItem).join(', ') : formatarItem(valor)
}

const sanitizeFileName = (valor: string): string =>
  valor
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'aplicacao'

export const montarPayloadAplicacao = async (
  clienteId: string,
  aplicacaoId: string,
): Promise<AplicacaoExportPayload | null> => {
  const cliente = await firestoreClientesService.buscarCliente(clienteId)
  if (!cliente) {
    return null
  }

  const aplicacao = cliente.aplicacoes.find((item) => item.id === aplicacaoId)
  if (!aplicacao) {
    return null
  }

  const funcionalidades = aplicacao.funcionalidades.map((funcionalidade: Funcionalidade) => ({
    id: funcionalidade.id,
    nome: funcionalidade.nome,
    descricao: funcionalidade.descricao,
    pontosImportantes: funcionalidade.pontosImportantes,
    usuarios: funcionalidade.usuarios.map((usuario) => ({
      nome: usuario.nome,
      acoes: usuario.acoes,
    })),
    entidades: funcionalidade.entidades.map((entidade) => ({
      nome: entidade.nome,
      campos: entidade.campos,
      relacionamentos: entidade.relacionamentos,
    })),
  }))
  const respostasBriefing = await listarRespostasConcluidasMaisRecentes(clienteId, aplicacaoId)

  return {
    cliente: {
      id: cliente.id,
      nome: cliente.nome,
      status: cliente.status,
      dataUltimaAlteracao: formatarData(cliente.dataUltimaAlteracao),
    },
    aplicacao: {
      id: aplicacao.id,
      nome: aplicacao.nome,
      funcionalidades,
    },
    respostasBriefing,
  }
}

export const exportarAplicacaoJson = async (clienteId: string, aplicacaoId: string): Promise<void> => {
  const payload = await montarPayloadAplicacao(clienteId, aplicacaoId)
  if (!payload) {
    throw new Error('Cliente ou aplicação não encontrados.')
  }

  const conteudo = JSON.stringify(payload, null, 2)
  const blob = new Blob([conteudo], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `aplicacao_${sanitizeFileName(payload.aplicacao.nome)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    padding: 30,
    gap: 12,
  },
  header: {
    marginBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#d1d5db',
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 700,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 4,
  },
  label: {
    fontSize: 10,
    color: '#475569',
    fontWeight: 700,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  section: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 700,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 11,
    lineHeight: 1.6,
    marginBottom: 4,
  },
  list: {
    fontSize: 11,
    lineHeight: 1.6,
    marginLeft: 12,
    marginTop: 4,
  },
  small: {
    fontSize: 10,
    color: '#334155',
  },
  responseFormTitle: {
    fontSize: 13,
    fontWeight: 700,
    marginBottom: 4,
  },
  responseSectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 6,
    marginBottom: 3,
  },
  responseQuestion: {
    fontSize: 10,
    lineHeight: 1.5,
    marginBottom: 3,
  },
  calculationGroupTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 6,
    marginBottom: 3,
  },
  calculationLine: {
    fontSize: 10,
    lineHeight: 1.5,
    marginBottom: 2,
  },
})

export const AplicacaoPDF = ({
  cliente,
  aplicacao,
  respostasBriefing = [],
  calculoSelecionado,
}: {
  cliente: Cliente
  aplicacao: { id: string; nome: string; funcionalidades: Funcionalidade[] }
  respostasBriefing?: RespostaBriefing[]
  calculoSelecionado?: CalculoSalvo
}) => {
  const totalFuncionalidades = aplicacao.funcionalidades.length
  const totalUsuarios = aplicacao.funcionalidades.reduce(
    (total, funcionalidade) => total + funcionalidade.usuarios.length,
    0,
  )
  const totalEntidades = aplicacao.funcionalidades.reduce(
    (total, funcionalidade) => total + funcionalidade.entidades.length,
    0,
  )

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>{aplicacao.nome}</Text>
          <Text style={styles.subtitle}>Cliente: {cliente.nome}</Text>
          <Text style={styles.subtitle}>Status: {cliente.status}</Text>
          <Text style={styles.subtitle}>Última alteração: {formatarData(cliente.dataUltimaAlteracao)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Resumo</Text>
          <Text style={styles.paragraph}>Total de funcionalidades: {totalFuncionalidades}</Text>
          <Text style={styles.paragraph}>Total de usuários: {totalUsuarios}</Text>
          <Text style={styles.paragraph}>Total de entidades: {totalEntidades}</Text>
        </View>

        {calculoSelecionado && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cálculo selecionado</Text>
            <Text style={styles.calculationGroupTitle}>Parâmetros</Text>
            <Text style={styles.calculationLine}>
              Meta de faturamento: {formatCurrency(calculoSelecionado.inputs.metaFaturamento)} a cada {calculoSelecionado.inputs.periodoMeta} meses
            </Text>
            <Text style={styles.calculationLine}>Valor-hora: {formatCurrency(calculoSelecionado.inputs.valorHora)}</Text>
            <Text style={styles.calculationLine}>
              Tecnologia: {TECNOLOGIAS.find((item) => item.id === calculoSelecionado.inputs.tecnologia)?.label ?? calculoSelecionado.inputs.tecnologia}
            </Text>
            <Text style={styles.calculationLine}>
              Complexidade: {COMPLEXIDADES.find((item) => item.id === calculoSelecionado.inputs.complexidade)?.label ?? calculoSelecionado.inputs.complexidade}
            </Text>
            <Text style={styles.calculationLine}>
              Período do projeto: {formatarDataCurta(calculoSelecionado.inputs.dataInicio)} a {formatarDataCurta(calculoSelecionado.inputs.dataFim)}
            </Text>
            <Text style={styles.calculationLine}>
              Funcionalidades: {calculoSelecionado.inputs.quantidadeFuncionalidades} · Entidades únicas: {calculoSelecionado.inputs.quantidadeEntidadesUnicas}
            </Text>
            <Text style={styles.calculationLine}>
              Cotação do dólar: R$ {calculoSelecionado.inputs.cotacaoDolar.toFixed(2)} ({calculoSelecionado.cotacao.origem === 'ptax' ? 'PTAX' : 'Manual'}; {formatarDataCurta(calculoSelecionado.cotacao.data)})
            </Text>
            <Text style={styles.calculationGroupTitle}>Resultados</Text>
            <Text style={styles.calculationLine}>Duração estimada: {calculoSelecionado.resultado.mesesProjeto} mês(es)</Text>
            <Text style={styles.calculationLine}>Horas totais: {calculoSelecionado.resultado.horasTotais}h</Text>
            <Text style={styles.calculationLine}>Custo de desenvolvimento: {formatCurrency(calculoSelecionado.resultado.custoDesenvolvimento)}</Text>
            <Text style={styles.calculationLine}>
              Hospedagem mensal: {formatarUSD(calculoSelecionado.resultado.custoMensalHospedagemUSD)} ({formatCurrency(calculoSelecionado.resultado.custoMensalHospedagem)})
            </Text>
            <Text style={styles.calculationLine}>Custo de tecnologia: {formatCurrency(calculoSelecionado.resultado.custoTecnologia)}</Text>
            <Text style={styles.calculationLine}>Alocação da meta: {formatCurrency(calculoSelecionado.resultado.alocacaoMeta)}</Text>
            <Text style={styles.calculationLine}>Preço total: {formatCurrency(calculoSelecionado.resultado.precoTotal)}</Text>
            <Text style={styles.calculationLine}>Mensalidade: {formatCurrency(calculoSelecionado.resultado.mensalidade)}</Text>
          </View>
        )}

        {aplicacao.funcionalidades.length === 0 ? (
          <View style={styles.section}>
            <Text style={styles.paragraph}>Nenhuma funcionalidade cadastrada para esta aplicação.</Text>
          </View>
        ) : (
          aplicacao.funcionalidades.map((funcionalidade, index) => (
            <View key={funcionalidade.id} style={styles.section} break>
              <Text style={styles.sectionTitle}>{index + 1}. {normalizarTextos(funcionalidade.nome) || 'Funcionalidade sem nome'}</Text>
              <Text style={styles.label}>Descrição</Text>
              <Text style={styles.paragraph}>{normalizarTextos(funcionalidade.descricao) || 'Descrição não informada.'}</Text>

              <Text style={styles.label}>Pontos importantes</Text>
              <Text style={styles.paragraph}>{normalizarTextos(funcionalidade.pontosImportantes) || 'Nenhum ponto importante informado.'}</Text>

              <Text style={styles.label}>Usuários</Text>
              {funcionalidade.usuarios.length === 0 ? (
                <Text style={styles.small}>Nenhum usuário associado.</Text>
              ) : (
                funcionalidade.usuarios.map((usuario) => (
                  <Text key={`${funcionalidade.id}-${usuario.nome}`} style={styles.list}>
                    • {usuario.nome}: {usuario.acoes.length ? usuario.acoes.join(', ') : 'Sem ações informadas'}
                  </Text>
                ))
              )}

              <Text style={styles.label}>Entidades</Text>
              {funcionalidade.entidades.length === 0 ? (
                <Text style={styles.small}>Nenhuma entidade cadastrada.</Text>
              ) : (
                funcionalidade.entidades.map((entidade, entidadeIndex) => (
                  <View key={`${funcionalidade.id}-${entidade.id || entidadeIndex}`} style={{ marginTop: 8 }}>
                    <Text style={styles.paragraph}>- {entidade.nome}</Text>
                    <Text style={styles.small}>Campos: {entidade.campos.length ? entidade.campos.join(', ') : 'Nenhum campo informado'}</Text>
                    <Text style={styles.small}>
                      Relacionamentos:{' '}
                      {entidade.relacionamentos.length
                        ? entidade.relacionamentos
                            .map(
                              (relacionamento) =>
                                `${relacionamento.entidadeOrigem} (${relacionamento.entidadeOrigemId}) → ${relacionamento.entidadeDestino} (${relacionamento.entidadeDestinoId})`,
                              )
                            .join('; ')
                        : 'Nenhum relacionamento definido'}
                    </Text>
                  </View>
                ))
              )}
            </View>
          ))
        )}

        {respostasBriefing.length > 0 && (
          <View style={styles.section} break>
            <Text style={styles.sectionTitle}>Respostas de briefing</Text>
            {respostasBriefing.map((resposta) => {
              const formulario = resposta.snapshotFormulario
              const secoes = formulario
                ? [...formulario.secoes]
                    .filter((secao) => secao.ativo)
                    .sort((a, b) => a.ordem - b.ordem)
                : []

              return (
                <View key={resposta.id} style={{ marginTop: 8 }}>
                  <Text style={styles.responseFormTitle}>{formulario?.nome ?? resposta.idFormulario}</Text>
                  <Text style={styles.small}>
                    Concluído em: {formatarData(resposta.concluidoEm ?? resposta.atualizadoEm)}
                  </Text>

                  {formulario ? (
                    secoes.map((secao) => (
                      <View key={secao.id} style={{ marginTop: 6 }}>
                        <Text style={styles.responseSectionTitle}>{secao.titulo}</Text>
                        {[...secao.perguntas]
                          .filter((pergunta) => pergunta.ativo)
                          .sort((a, b) => a.ordem - b.ordem)
                          .map((pergunta) => (
                            <Text key={pergunta.id} style={styles.responseQuestion}>
                              {pergunta.enunciado}: {formatarValorResposta(resposta.respostas[pergunta.id], pergunta)}
                            </Text>
                          ))}
                      </View>
                    ))
                  ) : (
                    Object.entries(resposta.respostas).map(([idPergunta, valor]) => (
                      <Text key={idPergunta} style={styles.responseQuestion}>
                        {idPergunta}: {formatarValorResposta(valor)}
                      </Text>
                    ))
                  )}
                </View>
              )
            })}
          </View>
        )}
      </Page>
    </Document>
  )
}

export const exportarAplicacaoPdf = async (clienteId: string, aplicacaoId: string): Promise<void> => {
  const cliente = await firestoreClientesService.buscarCliente(clienteId)
  if (!cliente) {
    throw new Error('Cliente não encontrado.')
  }

  const aplicacao = cliente.aplicacoes.find((item) => item.id === aplicacaoId)
  if (!aplicacao) {
    throw new Error('Aplicação não encontrada.')
  }

  const calculoSelecionado = aplicacao.calculoSelecionadoId
    ? await firestoreCalculadoraService.buscarPorId(clienteId, aplicacao.calculoSelecionadoId)
    : null
  if (aplicacao.calculoSelecionadoId && !calculoSelecionado) {
    throw new Error('O cálculo selecionado não foi encontrado.')
  }
  if (calculoSelecionado && calculoSelecionado.idAplicacao !== aplicacaoId) {
    throw new Error('O cálculo selecionado não pertence a esta aplicação.')
  }

  const respostasBriefing = await listarRespostasConcluidasMaisRecentes(clienteId, aplicacaoId)
  const blob = await pdf(
    <AplicacaoPDF
      cliente={cliente}
      aplicacao={aplicacao}
      respostasBriefing={respostasBriefing}
      calculoSelecionado={calculoSelecionado ?? undefined}
    />,
  ).toBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `aplicacao_${sanitizeFileName(aplicacao.nome)}.pdf`
  link.click()
  URL.revokeObjectURL(url)
}
