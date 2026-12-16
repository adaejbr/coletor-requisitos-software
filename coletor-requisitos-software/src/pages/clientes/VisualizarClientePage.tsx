import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BasicCard } from '@/components/cards'
import { useClientes } from '@/hooks/useClientes'
import type { Cliente } from '@/types'
import { Button, ButtonLink } from '@/components/buttons'
import { useToast } from '@/components/toast-provider/ToastProvider'
import { useAuth } from '@/context/AuthContext'

export default function DetalhesClientePage() {
  const { clienteId } = useParams()
  const navigate = useNavigate()
  const {
    buscarCliente,
    removerAplicacao,
    adicionarUsuarioCompartilhado,
    removerUsuarioCompartilhado,
  } = useClientes()
  const { showToast } = useToast()
  const { user } = useAuth()
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [loading, setLoading] = useState(true)
  const [mostrarCompartilhamento, setMostrarCompartilhamento] = useState(false)
  const [novoUsuarioId, setNovoUsuarioId] = useState('')
  const [salvandoCompartilhamento, setSalvandoCompartilhamento] = useState(false)

  useEffect(() => {
    const carregarCliente = async () => {
      if (!clienteId) {
        navigate('/', { replace: true })
        return
      }

      const dados = await buscarCliente(clienteId)
      if (!dados) {
        navigate('/', { replace: true })
        return
      }

      setCliente(dados)
      setLoading(false)
    }

    carregarCliente()
  }, [clienteId, navigate, buscarCliente])

  if (loading) {
    return <section className="page"><p>Carregando cliente...</p></section>
  }

  if (!cliente) {
    return <section className="page"><p>Cliente não encontrado.</p></section>
  }

  const handleRemoverAplicacao = async (aplicacaoId: string) => {
    const confirmar = window.confirm('Deseja remover esta aplicação?')
    if (!confirmar) return

    try {
      await removerAplicacao(cliente.id, aplicacaoId)
      const dados = await buscarCliente(cliente.id)
      setCliente(dados)
      showToast('Aplicação removida com sucesso.')
    } catch (error) {
      console.error(error)
      showToast('Não foi possível remover a aplicação.')
    }
  }

  const handleAdicionarUsuario = async () => {
    const userId = novoUsuarioId.trim()
    if (!userId) {
      showToast('Informe o UID do usuário.')
      return
    }
    if (userId === cliente.ownerId || cliente.sharedWith.includes(userId)) {
      showToast('Este usuário já tem acesso ao cliente.')
      return
    }

    setSalvandoCompartilhamento(true)
    try {
      await adicionarUsuarioCompartilhado(cliente.id, userId)
      setCliente((atual) =>
        atual ? { ...atual, sharedWith: [...new Set([...atual.sharedWith, userId])] } : atual,
      )
      setNovoUsuarioId('')
      showToast('Acesso concedido ao cliente.')
    } catch (error) {
      console.error(error)
      showToast(error instanceof Error ? error.message : 'Não foi possível compartilhar o cliente.')
    } finally {
      setSalvandoCompartilhamento(false)
    }
  }

  const handleRemoverUsuario = async (userId: string) => {
    if (!window.confirm('Deseja remover o acesso deste usuário a todos os dados do cliente?')) return

    setSalvandoCompartilhamento(true)
    try {
      await removerUsuarioCompartilhado(cliente.id, userId)
      setCliente((atual) =>
        atual ? { ...atual, sharedWith: atual.sharedWith.filter((id) => id !== userId) } : atual,
      )
      showToast('Acesso removido.')
    } catch (error) {
      console.error(error)
      showToast(error instanceof Error ? error.message : 'Não foi possível remover o acesso.')
    } finally {
      setSalvandoCompartilhamento(false)
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Cliente</p>
          <h1>{cliente.nome}</h1>
        </div>
        <div className="button-row">
          <ButtonLink to={`/clientes/${cliente.id}/aplicacoes/nova`} variant="primary">
            Nova Aplicação
          </ButtonLink>
          <ButtonLink to={`/clientes/${cliente.id}/editar`} variant="secondary">
            Editar Cliente
          </ButtonLink>
          <Button
            variant="secondary"
            aria-expanded={mostrarCompartilhamento}
            onClick={() => setMostrarCompartilhamento((mostrar) => !mostrar)}
          >
            Compartilhar dados
          </Button>
          <ButtonLink to="/" variant="ghost">
            Voltar
          </ButtonLink>
        </div>
      </div>

      <BasicCard className="detail-summary">
        <p>
          <strong>Status:</strong> {cliente.status}
        </p>
        <p>
          <strong>Última alteração:</strong>{' '}
          {new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }).format(new Date(cliente.dataUltimaAlteracao))}
        </p>
      </BasicCard>

      {mostrarCompartilhamento && (
        <BasicCard>
          <h2>Compartilhar dados</h2>
          <p>Usuários com acesso podem visualizar todos os dados deste cliente.</p>
          <p>Usuários são identificados pelo UID da conta Firebase.</p>
          {!cliente.ownerId && (
            <p role="alert" className="text-red-700">
              Este cliente não tem proprietário cadastrado; não é possível alterar o compartilhamento.
            </p>
          )}
          <ul>
            {cliente.ownerId && (
              <li>
                <code>{cliente.ownerId}</code> <strong>(proprietário)</strong>
              </li>
            )}
            {[...new Set(cliente.sharedWith)].map((userId) => (
              <li key={userId} className="flex items-center justify-between gap-3">
                <code>{userId}</code>
                {user?.uid === cliente.ownerId && (
                  <Button
                    variant="danger"
                    disabled={salvandoCompartilhamento}
                    onClick={() => handleRemoverUsuario(userId)}
                  >
                    Remover acesso
                  </Button>
                )}
              </li>
            ))}
            {cliente.sharedWith.length === 0 && (
              <li className="text-gray-600">Nenhum outro usuário tem acesso.</li>
            )}
          </ul>
          {user?.uid === cliente.ownerId && (
            <div className="button-row">
              <label>
                UID do usuário
                <input
                  type="text"
                  value={novoUsuarioId}
                  onChange={(event) => setNovoUsuarioId(event.target.value)}
                  placeholder="Cole o UID da conta Firebase"
                  disabled={salvandoCompartilhamento}
                />
              </label>
              <Button disabled={salvandoCompartilhamento} onClick={handleAdicionarUsuario}>
                {salvandoCompartilhamento ? 'Salvando...' : 'Adicionar usuário'}
              </Button>
            </div>
          )}
        </BasicCard>
      )}

      <div className="card-grid">
        {cliente.aplicacoes.map((aplicacao) => (
          <BasicCard key={aplicacao.id}>
            <h2>{aplicacao.nome}</h2>
            <p>{aplicacao.funcionalidades.length} funcionalidade(s)</p>
            <div className="button-row">
              <ButtonLink to={`/clientes/${cliente.id}/aplicacoes/${aplicacao.id}`} variant="secondary">
                Ver detalhes
              </ButtonLink>
              <ButtonLink to={`/clientes/${cliente.id}/aplicacoes/${aplicacao.id}/editar`} variant="ghost">
                Editar
              </ButtonLink>
              <Button onClick={() => handleRemoverAplicacao(aplicacao.id)} variant="danger">
                Excluir
              </Button>
            </div>
          </BasicCard>
        ))}

        {cliente.aplicacoes.length === 0 && (
          <div className="empty-state">
            <p>Este cliente ainda não possui aplicações cadastradas.</p>
          </div>
        )}
      </div>
    </section>
  )
}
