import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { Button, ButtonLink } from '@/components/buttons'
import { useToast } from '@/components/toast-provider/ToastProvider'
import { FormCard } from '@/components/cards'
import { useClientes } from '@/hooks/useClientes'
import { CLIENTE_STATUS } from '@/types'
import { useAuth } from '@/context/AuthContext'

const schema = z.object({
  nome: z.string().trim().min(1, 'O nome do cliente é obrigatório.'),
  status: z.enum(CLIENTE_STATUS),
})

type FormValues = z.infer<typeof schema>

export default function NovoClientePage() {
  const navigate = useNavigate()
  const { clienteId } = useParams()
  const { showToast } = useToast()
  const { user } = useAuth()
  const { buscarCliente, adicionarCliente, atualizarCliente } = useClientes()
  const isEditMode = Boolean(clienteId)
  const [isLoading, setIsLoading] = useState(isEditMode)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: '',
      status: 'em andamento',
    },
  })

  useEffect(() => {
    const carregarCliente = async () => {
      if (!clienteId) {
        setIsLoading(false)
        return
      }

      const cliente = await buscarCliente(clienteId)

      if (!cliente) {
        navigate('/', { replace: true })
        return
      }

      form.reset({
        nome: cliente.nome,
        status: cliente.status,
      })
      setIsLoading(false)
    }

    carregarCliente()
  }, [clienteId, form, navigate, buscarCliente])

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEditMode && clienteId) {
        await atualizarCliente(clienteId, {
          nome: values.nome.trim(),
          status: values.status,
          dataUltimaAlteracao: new Date(),
        })
        showToast('Cliente atualizado com sucesso.')
      } else {
        if (!user) {
          throw new Error('É necessário entrar para cadastrar um cliente.')
        }

        const novoCliente = {
          id: crypto.randomUUID(),
          ownerId: user.uid,
          nome: values.nome.trim(),
          status: values.status,
          dataUltimaAlteracao: new Date(),
          aplicacoes: [],
          sharedWith: [],
        }

        await adicionarCliente(novoCliente)
        showToast('Cliente salvo com sucesso.')
      }

      const redirectPath = clienteId ? `/clientes/${clienteId}` : '/'
      navigate(redirectPath, { replace: true })
    } catch (error) {
      console.error(error)
      showToast('Não foi possível salvar o cliente.')
    }
  }

  const cancelarPath = clienteId ? `/clientes/${clienteId}` : '/'

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Cliente</p>
          <h1>{isEditMode ? 'Editar Cliente' : 'Novo Cliente'}</h1>
        </div>
        <ButtonLink to={cancelarPath} variant="ghost">
          Voltar
        </ButtonLink>
      </div>

      <FormCard onSubmit={form.handleSubmit(onSubmit)}>
        <label>
          Nome
          <input
            type="text"
            placeholder="Digite o nome do cliente"
            {...form.register('nome')}
          />
          {form.formState.errors.nome && (
            <span className="field-error">{form.formState.errors.nome.message}</span>
          )}
        </label>

        <label>
          Status
          <select {...form.register('status')}>
            {CLIENTE_STATUS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {form.formState.errors.status && (
            <span className="field-error">{form.formState.errors.status.message}</span>
          )}
        </label>

        <div className="button-row">
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? 'Carregando...' : isEditMode ? 'Salvar alterações' : 'Salvar cliente'}
          </Button>
          <ButtonLink to={cancelarPath} variant="ghost">
            Cancelar
          </ButtonLink>
        </div>
      </FormCard>
    </section>
  )
}
