/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { v4 as uuidv4 } from 'uuid'
import { Button } from '@/components/buttons'
import { FormularioBriefingBuilder } from '@/components/briefing/FormularioBriefingBuilder'
import { useBriefingForms } from '@/hooks/useBriefingForms'
import { useAuth } from '@/context/AuthContext'
import type { FormularioBriefing } from '@/types/briefing'

const criarFormularioPadrao = (ownerId: string): FormularioBriefing => ({
  id: uuidv4(),
  nome: '',
  descricao: '',
  ativo: true,
  versao: 1,
  secoes: [],
  criadoEm: new Date().toISOString(),
  atualizadoEm: new Date().toISOString(),
  sharedWith: [],
  ownerId,
})

export default function FormularioBriefingPage() {
  const { idFormulario } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { formularios, loading, salvarFormulario } = useBriefingForms()
  const [formularioInicial, setFormularioInicial] = useState<FormularioBriefing | null>(null)

  useEffect(() => {
    if (!idFormulario) {
      if (user) {
        setFormularioInicial(criarFormularioPadrao(user.uid))
      }
      return
    }

    const encontrado = formularios.find((formulario) => formulario.id === idFormulario)
    setFormularioInicial(encontrado ?? null)
  }, [formularios, idFormulario, user])

  const titulo = useMemo(
    () => (idFormulario ? 'Editar formulário' : 'Novo formulário'),
    [idFormulario],
  )

  const handleSave = async (formulario: FormularioBriefing) => {
    const formularioCompleto: FormularioBriefing = {
      ...formulario,
      criadoEm: formulario.criadoEm || new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      versao: formulario.versao || 1,
      ownerId: formulario.ownerId || user?.uid || '',
    }

    await salvarFormulario(formularioCompleto)
    navigate('/configuracoes/formularios')
  }

  if (loading && idFormulario) {
    return (
      <section className="page">
        <div className="empty-state">
          <p>Carregando formulário...</p>
        </div>
      </section>
    )
  }

  if (idFormulario && !formularioInicial) {
    return (
      <section className="page">
        <div className="empty-state">
          <p>Formulário não encontrado ou sem acesso de edição.</p>
          <Button type="button" variant="secondary" onClick={() => navigate('/configuracoes/formularios')}>
            Voltar aos formulários
          </Button>
        </div>
      </section>
    )
  }

  if (idFormulario && formularioInicial && formularioInicial.ownerId !== user?.uid) {
    return (
      <section className="page">
        <div className="empty-state">
          <p>Somente o proprietário pode editar este formulário.</p>
          <Button type="button" variant="secondary" onClick={() => navigate('/configuracoes/formularios')}>
            Voltar aos formulários
          </Button>
        </div>
      </section>
    )
  }

  if (!formularioInicial) {
    return null
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Configuração</p>
          <h1>{titulo}</h1>
        </div>
      </div>

      <FormularioBriefingBuilder
        initialFormulario={formularioInicial}
        onSave={handleSave}
        onCancel={() => navigate('/configuracoes/formularios')}
      />
    </section>
  )
}
