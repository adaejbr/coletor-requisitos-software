import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/components/toast-provider/ToastProvider'
import { useCalculadora } from '@/hooks/useCalculadora'
import { formatCurrency } from '@/services/calculadora'
import { firestoreClientesService } from '@/services/firestoreClientesService'
import { TECNOLOGIAS, COMPLEXIDADES, PERCENTUAIS_MANUTENCAO } from '@/types/calculadora'
import type { ComplexidadeId } from '@/types/calculadora'
import { BasicCard } from '@/components/cards'
import { Button, ButtonLink } from '@/components/buttons'
import type { CalculadoraInputs, CalculadoraResultado } from '@/types/calculadora'

export default function CalculadoraPage() {
  const { clienteId, aplicacaoId } = useParams()
  const { user, loading: authLoading } = useAuth()
  const { showToast } = useToast()
  const {
    historico,
    calculoSelecionadoId,
    loading,
    salvandoSelecao,
    calculando,
    cotacao,
    cotacaoLoading,
    setCotacao,
    carregarHistorico,
    selecionarCalculoParaPdf,
    buscarCotacao,
    calcular,
    salvarCalculo,
    removerCalculo,
  } = useCalculadora(clienteId, aplicacaoId)

  const [inputs, setInputs] = useState<CalculadoraInputs>(() => {
      const today = new Date()
      const endDate = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000)
      return {
        metaFaturamento: 1000,
        periodoMeta: 12,
        valorHora: 30,
        cotacaoDolar: 5.30,
        tecnologia: 'aws',
        complexidade: 'media',
        dataInicio: today.toISOString().split('T')[0],
        dataFim: endDate.toISOString().split('T')[0],
        quantidadeFuncionalidades: 0,
        quantidadeEntidadesUnicas: 0,
      }
  })
  const [cotacaoDolarTexto, setCotacaoDolarTexto] = useState('5,30')

  const [resultado, setResultado] = useState<CalculadoraResultado | null>(null)
  const [errors, setErrors] = useState<Partial<Record<keyof CalculadoraInputs, string>>>({})
  const [loadingAplicacao, setLoadingAplicacao] = useState(true)
  const [aplicacaoCarregada, setAplicacaoCarregada] = useState(false)

  const handleBuscarCotacao = useCallback(async () => {
    const cotacaoAtualizada = await buscarCotacao()
    if (!cotacaoAtualizada) return

    setInputs(prev => ({ ...prev, cotacaoDolar: cotacaoAtualizada.valor }))
    setCotacaoDolarTexto(cotacaoAtualizada.valor.toFixed(2).replace('.', ','))
  }, [buscarCotacao])

  useEffect(() => {
    if (authLoading || !user || !clienteId || !aplicacaoId) return
    void carregarHistorico()
  }, [authLoading, user, clienteId, aplicacaoId, carregarHistorico])

  useEffect(() => {
    if (authLoading) return
    if (!user || !clienteId || !aplicacaoId) return

    let active = true
    const carregarAplicacao = async () => {
      try {
        const aplicacao = await firestoreClientesService.buscarAplicacao(clienteId, aplicacaoId)
        if (!aplicacao) {
          throw new Error('Aplicação não encontrada.')
        }

        const quantidadeEntidadesUnicas = new Set(
          aplicacao.funcionalidades.flatMap(funcionalidade =>
            funcionalidade.entidades.map(entidade => entidade.nome.trim().toLowerCase())
          )
        ).size
        if (active) {
          setInputs(prev => ({
            ...prev,
            quantidadeFuncionalidades: aplicacao.funcionalidades.length,
            quantidadeEntidadesUnicas,
          }))
          setAplicacaoCarregada(true)
        }
      } catch (error) {
        console.error(error)
        if (active) showToast('Não foi possível carregar os dados da aplicação para o cálculo.')
      } finally {
        if (active) setLoadingAplicacao(false)
      }
    }

    void carregarAplicacao()
    return () => {
      active = false
    }
  }, [authLoading, user, clienteId, aplicacaoId, showToast])

  useEffect(() => {
    if (authLoading || !user || !clienteId || !aplicacaoId) return
    if (!cotacao && !cotacaoLoading) {
      void buscarCotacao()
    }
  }, [authLoading, user, clienteId, aplicacaoId, buscarCotacao, cotacao, cotacaoLoading])

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof CalculadoraInputs, string>> = {}

    if (!inputs.metaFaturamento || inputs.metaFaturamento <= 0) {
      newErrors.metaFaturamento = 'Informe um valor maior que zero'
    }
    if (!inputs.periodoMeta || inputs.periodoMeta < 1) {
      newErrors.periodoMeta = 'Informe pelo menos 1 mês'
    }
    if (!inputs.valorHora || inputs.valorHora <= 0) {
      newErrors.valorHora = 'Informe um valor maior que zero'
    }
    if (!inputs.cotacaoDolar || inputs.cotacaoDolar <= 0) {
      newErrors.cotacaoDolar = 'Informe uma cotação válida (maior que zero)'
    }
    if (!inputs.dataInicio) {
      newErrors.dataInicio = 'Informe a data de início'
    }
    if (!inputs.dataFim) {
      newErrors.dataFim = 'Informe a data de término'
    }
    if (inputs.dataInicio && inputs.dataFim) {
      const dIni = new Date(inputs.dataInicio)
      const dFim = new Date(inputs.dataFim)
      if (dFim < dIni) {
        newErrors.dataFim = 'A data de término deve ser igual ou posterior à data de início'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const inputsParaCalculo = {
      ...inputs,
      cotacaoDolar: cotacao?.valor ?? inputs.cotacaoDolar,
    }
    const result = await calcular(inputsParaCalculo)
    if (result) {
      setResultado(result)
    }
  }

  const handleSalvar = async () => {
    if (!resultado) return
    const cotacaoUsada = cotacao ?? { valor: inputs.cotacaoDolar, data: new Date().toISOString().split('T')[0], origem: 'manual' as const }
    await salvarCalculo({
      ...inputs,
      cotacaoDolar: cotacao?.valor ?? inputs.cotacaoDolar,
    }, resultado, cotacaoUsada)
  }

  const handleCotacaoChange = (value: string) => {
    setCotacaoDolarTexto(value)
    const normalized = value.trim().replace(',', '.')
    const num = Number(normalized)
    if (normalized && Number.isFinite(num) && num > 0) {
      setInputs(prev => ({ ...prev, cotacaoDolar: num }))
      setCotacao({
        valor: num,
        data: new Date().toISOString().split('T')[0],
        origem: 'manual',
      })
    } else {
      setInputs(prev => ({ ...prev, cotacaoDolar: 0 }))
      setCotacao(null)
    }
  }

  const handleCotacaoBlur = () => {
    const cotacaoAtual = cotacao?.valor ?? inputs.cotacaoDolar
    if (cotacaoAtual > 0) {
      setCotacaoDolarTexto(cotacaoAtual.toFixed(2).replace('.', ','))
    }
    validate()
  }

  const tecnologia = TECNOLOGIAS.find(t => t.id === inputs.tecnologia)

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Calculadora de Preços</p>
          <h1>Estimar Preço do Projeto</h1>
        </div>
        <ButtonLink to={`/clientes/${clienteId}/aplicacoes/${aplicacaoId}`} variant="ghost">
          ← Voltar à aplicação
        </ButtonLink>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulário */}
        <div className="lg:col-span-2">
          <BasicCard className="grid gap-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 16h.01M9 10h.01M9 14h.01M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
                Dados do Projeto
              </h2>
              <p className="text-gray-500 mt-1">Preencha os campos abaixo para gerar a estimativa de preço.</p>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-5">
              {/* Meta + Período */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="metaFaturamento" className="block text-sm font-medium text-gray-700 mb-1">
                    Meta de faturamento
                  </label>
                  <div className="flex items-center border border-gray-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                    <span className="pl-3 text-gray-400">R$</span>
                    <input
                      id="metaFaturamento"
                      type="number"
                      value={inputs.metaFaturamento}
                      onChange={(e) => setInputs(prev => ({ ...prev, metaFaturamento: parseFloat(e.target.value) || 0 }))}
                      onBlur={() => validate()}
                      min="1"
                      step="0.01"
                      required
                      className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2.5 focus:outline-none focus:ring-0 text-sm"
                      placeholder="0,00"
                      disabled={calculando}
                    />
                  </div>
                  {errors.metaFaturamento && <p className="mt-1 text-sm text-red-600">{errors.metaFaturamento}</p>}
                </div>

                <div>
                  <label htmlFor="periodoMeta" className="block text-sm font-medium text-gray-700 mb-1">
                    Período da meta (meses)
                  </label>
                  <input
                    id="periodoMeta"
                    type="number"
                    value={inputs.periodoMeta}
                    onChange={(e) => setInputs(prev => ({ ...prev, periodoMeta: parseInt(e.target.value) || 0 }))}
                    onBlur={() => validate()}
                    min="1"
                    step="1"
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="12"
                    disabled={calculando}
                  />
                  {errors.periodoMeta && <p className="mt-1 text-sm text-red-600">{errors.periodoMeta}</p>}
                </div>
              </div>

              {/* Valor hora */}
              <div>
                <label htmlFor="valorHora" className="block text-sm font-medium text-gray-700 mb-1">
                  Valor da hora técnica
                </label>
                <div className="flex items-center border border-gray-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                  <span className="pl-3 text-gray-400">R$</span>
                  <input
                    id="valorHora"
                    type="number"
                    value={inputs.valorHora}
                    onChange={(e) => setInputs(prev => ({ ...prev, valorHora: parseFloat(e.target.value) || 0 }))}
                    onBlur={() => validate()}
                    min="1"
                    step="0.01"
                    required
                    className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2.5 focus:outline-none focus:ring-0 text-sm"
                    placeholder="0,00"
                    disabled={calculando}
                  />
                  <span className="pr-3 text-gray-400 text-xs">/hora</span>
                </div>
                {errors.valorHora && <p className="mt-1 text-sm text-red-600">{errors.valorHora}</p>}
              </div>

              {/* Cotação do Dólar */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1 items-center gap-2">
                  Cotação do Dólar (R$)
                  {cotacao?.origem === 'ptax' && (
                    <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full">PTAX</span>
                  )}
                  {cotacao?.origem === 'manual' && (
                    <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">Manual</span>
                  )}
                </label>
                <div className="flex gap-2">
                  <div className="flex flex-1 items-center border border-gray-300 rounded-lg bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent">
                    <span className="pl-3 text-gray-400">R$</span>
                    <input
                      id="cotacaoDolar"
                      type="text"
                      value={cotacao?.origem === 'ptax'
                        ? cotacao.valor.toFixed(2).replace('.', ',')
                        : cotacaoDolarTexto}
                      onChange={(e) => handleCotacaoChange(e.target.value)}
                      onBlur={handleCotacaoBlur}
                      required
                      className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2.5 focus:outline-none focus:ring-0 text-sm"
                      placeholder="5,00"
                      disabled={calculando || cotacaoLoading}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleBuscarCotacao}
                    disabled={cotacaoLoading}
                    className="whitespace-nowrap"
                  >
                    {cotacaoLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Buscando...
                      </>
                    ) : (
                      'Atualizar PTAX'
                    )}
                  </Button>
                </div>
                {errors.cotacaoDolar && <p className="mt-1 text-sm text-red-600">{errors.cotacaoDolar}</p>}
              </div>

              {/* Tecnologia (radio cards) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tecnologia usada</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {TECNOLOGIAS.map((tec) => (
                    <button
                      key={tec.id}
                      type="button"
                      onClick={() => setInputs(prev => ({ ...prev, tecnologia: tec.id }))}
                      disabled={calculando}
                      className={`relative flex flex-col items-center justify-center gap-1.5 p-4 border-2 rounded-xl text-center transition-all ${
                        inputs.tecnologia === tec.id
                          ? 'border-blue-500 bg-blue-50 shadow-sm ring-2 ring-blue-500/20'
                          : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <div className="text-2xl text-blue-600">
                        {tec.id === 'aws' && '☁️'}
                        {tec.id === 'heroku' && '🚀'}
                        {tec.id === 'github-pages' && '📄'}
                      </div>
                      <span className="font-medium text-gray-900">{tec.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Complexidade */}
              <div>
                <label htmlFor="complexidade" className="block text-sm font-medium text-gray-700 mb-1">
                  Complexidade do projeto
                </label>
                <select
                  id="complexidade"
                  value={inputs.complexidade}
                  onChange={(e) => setInputs(prev => ({ ...prev, complexidade: e.target.value as ComplexidadeId }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white"
                  disabled={calculando}
                >
                  {COMPLEXIDADES.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.label} (~{comp.horasPorMes}h/mês)
                    </option>
                  ))}
                </select>
              </div>

              {/* Datas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="dataInicio" className="block text-sm font-medium text-gray-700 mb-1">
                    Data de início
                  </label>
                  <input
                    id="dataInicio"
                    type="date"
                    value={inputs.dataInicio}
                    onChange={(e) => setInputs(prev => ({ ...prev, dataInicio: e.target.value }))}
                    onBlur={() => validate()}
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    disabled={calculando}
                  />
                  {errors.dataInicio && <p className="mt-1 text-sm text-red-600">{errors.dataInicio}</p>}
                </div>

                <div>
                  <label htmlFor="dataFim" className="block text-sm font-medium text-gray-700 mb-1">
                    Data de término
                  </label>
                  <input
                    id="dataFim"
                    type="date"
                    value={inputs.dataFim}
                    onChange={(e) => setInputs(prev => ({ ...prev, dataFim: e.target.value }))}
                    onBlur={() => validate()}
                    required
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    disabled={calculando}
                  />
                  {errors.dataFim && <p className="mt-1 text-sm text-red-600">{errors.dataFim}</p>}
                </div>
              </div>

              {loadingAplicacao && <p className="text-sm text-gray-500">Carregando funcionalidades e entidades...</p>}
              {!loadingAplicacao && !aplicacaoCarregada && (
                <p className="text-sm text-red-600">Não foi possível carregar os dados da aplicação para calcular.</p>
              )}
              <Button type="submit" className="w-full py-3" disabled={calculando || loadingAplicacao || !aplicacaoCarregada}>
                {calculando ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Calculando...
                  </>
                ) : (
                  'Calcular preço'
                )}
              </Button>
            </form>
          </BasicCard>
        </div>

        {/* Resultado */}
        <div>
          <BasicCard className="sticky top-6 grid gap-5 border-blue-200 bg-linear-to-br from-white to-blue-50">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Resultado
              </h2>
              <p className="text-gray-500 text-sm mt-1">Estimativa baseada nos dados informados.</p>
            </div>

            {!resultado ? (
              <div className="flex flex-col items-center justify-center py-10 border-2 border-dashed border-gray-300 rounded-xl text-center text-gray-500">
                <svg className="w-10 h-10 opacity-50 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 16h.01M9 10h.01M9 14h.01M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z" />
                </svg>
                <p>Preencha o formulário e clique em "Calcular preço" para ver a estimativa.</p>
              </div>
            ) : (
              <>
                <div className="bg-blue-600 text-white p-5 rounded-xl">
                  <div className="text-sm font-medium opacity-90">Preço estimado</div>
                  <div className="text-4xl font-bold mt-1">{formatCurrency(resultado.precoTotal)}</div>
                  <div className="text-sm opacity-80 mt-2">
                    Projeto de {resultado.mesesProjeto} {resultado.mesesProjeto === 1 ? 'mês' : 'meses'} · {resultado.horasTotais}h estimadas
                  </div>
                  <div className="text-sm opacity-80 mt-1">
                    {inputs.quantidadeFuncionalidades} funcionalidades + {inputs.quantidadeEntidadesUnicas} entidades únicas
                  </div>
                </div>

                <div className="grid gap-3">
                  <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                    <span className="flex items-center gap-2 text-gray-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Desenvolvimento
                    </span>
                    <span className="font-semibold text-gray-900">{formatCurrency(resultado.custoDesenvolvimento)}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                    <span className="flex items-center gap-2 text-gray-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                      </svg>
                      Tecnologia ({tecnologia?.label})
                    </span>
                    <span className="font-semibold text-gray-900">{formatCurrency(resultado.custoTecnologia)}</span>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-200">
                    <span className="flex items-center gap-2 text-gray-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      Alocação da meta
                    </span>
                    <span className="font-semibold text-gray-900">{formatCurrency(resultado.alocacaoMeta)}</span>
                  </div>
                </div>

                <p className="text-xs text-gray-500 pt-2">
                  O valor final considera horas técnicas, custos de infraestrutura e a parcela proporcional da meta de faturamento no período do projeto.
                </p>

                {/* Mensalidade */}
                <div className="bg-gray-900 text-white p-5 rounded-xl pt-2">
                  <div className="text-sm font-medium opacity-80">Mensalidade estimada</div>
                  <div className="text-4xl font-bold mt-1">{formatCurrency(resultado.mensalidade)}</div>
                  <div className="text-sm opacity-70 mt-1">
                    Baseada no custo de hospedagem + {Math.round((PERCENTUAIS_MANUTENCAO[inputs.complexidade] || 0) * 100)}% da complexidade
                  </div>
                </div>

                <div className="flex gap-3 pt-2 border-t border-gray-200">
                  <Button variant="primary" className="flex-1" onClick={handleSalvar} disabled={calculando}>
                    Salvar cálculo
                  </Button>
                </div>
              </>
            )}
          </BasicCard>
        </div>
      </div>

      {/* Histórico */}
      <BasicCard className="mt-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Histórico de Cálculos
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10">
            <svg className="animate-spin h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : historico.length === 0 ? (
          <div className="empty-state">
            <p>Nenhum cálculo salvo para esta aplicação.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {historico.map((calculo) => (
              <div key={calculo.id} className="border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 16h.01M9 10h.01M9 14h.01M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{formatCurrency(calculo.resultado.precoTotal)}</p>
                      <p className="text-sm text-gray-500">
                        {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(calculo.criadoEm))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <span>Incluir no PDF</span>
                      <input
                        type="checkbox"
                        role="switch"
                        aria-label="Incluir este cálculo no PDF"
                        checked={calculoSelecionadoId === calculo.id}
                        disabled={salvandoSelecao}
                        onChange={(event) => {
                          void selecionarCalculoParaPdf(event.target.checked ? calculo.id : null)
                        }}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className="relative h-6 w-11 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50"
                      />
                    </label>
                    <Button
                      variant="ghost"
                      onClick={() => removerCalculo(calculo.id)}
                      disabled={salvandoSelecao}
                      className="text-red-600 hover:bg-red-50 text-sm px-2 py-1"
                    >
                      Excluir
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-gray-500">Desenvolvimento</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(calculo.resultado.custoDesenvolvimento)}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-gray-500">Tecnologia</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(calculo.resultado.custoTecnologia)}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-gray-500">Alocação da meta</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(calculo.resultado.alocacaoMeta)}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-gray-200">
                    <p className="text-gray-500">Mensalidade</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(calculo.resultado.mensalidade)}</p>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-500">
                  <div>
                    <p>Meta</p>
                    <p className="font-medium text-gray-900">{formatCurrency(calculo.inputs.metaFaturamento)}/{calculo.inputs.periodoMeta} meses</p>
                  </div>
                  <div>
                    <p>Hora</p>
                    <p className="font-medium text-gray-900">{formatCurrency(calculo.inputs.valorHora)}/h</p>
                  </div>
                  <div>
                    <p>Cotação</p>
                    <p className="font-medium text-gray-900">R$ {calculo.inputs.cotacaoDolar.toFixed(2)} ({calculo.cotacao.origem === 'ptax' ? 'PTAX' : 'Manual'})</p>
                  </div>
                  <div>
                    <p>Período</p>
                    <p className="font-medium text-gray-900">{calculo.resultado.mesesProjeto} mês(es) · {calculo.resultado.horasTotais}h</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </BasicCard>
    </section>
  )
}