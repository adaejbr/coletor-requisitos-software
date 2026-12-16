import { ButtonLink } from '@/components/buttons'
import '../formularios-briefing/TutorialBriefingPage.css'

const sections = [
  { id: 'conta', label: 'Criar conta' },
  { id: 'compartilhamento', label: 'Compartilhar dados' },
]

export default function TutorialContaCompartilhamentoPage() {
  return (
    <section className="page tutorial-page">
      <div className="page-header tutorial-header">
        <div>
          <p className="eyebrow">Documentação</p>
          <h1>Conta e compartilhamento</h1>
        </div>
        <ButtonLink to="/tutoriais" variant="ghost">
          Voltar para tutoriais
        </ButtonLink>
      </div>

      <div className="docs-layout">
        <aside className="docs-sidebar">
          <div className="docs-sidebar-card">
            <p className="docs-kicker">Guia rápido</p>
            <nav className="docs-nav" aria-label="Índice do tutorial">
              {sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="docs-nav-link">
                  {section.label}
                </a>
              ))}
            </nav>
          </div>
        </aside>

        <article className="docs-content">
          <header className="docs-hero">
            <p className="eyebrow">Primeiros passos</p>
            <h2>Comece a usar a aplicação e colabore com sua equipe</h2>
            <p>
              Siga este guia para criar seu acesso, estimar custos de uma aplicação e conceder acesso aos dados de um cliente.
            </p>
          </header>

          <section id="conta" className="docs-section">
            <h3>1. Criar uma conta de acesso</h3>
            <ol className="docs-list">
              <li>Abra a tela <strong>Entrar</strong>. Se uma página protegida redirecionar você, ela abrirá essa tela automaticamente.</li>
              <li>Selecione <strong>Cadastrar-se</strong> abaixo do formulário.</li>
              <li>Informe seu e-mail e uma senha com pelo menos 6 caracteres.</li>
              <li>Clique em <strong>Cadastrar</strong>. Após o cadastro, você seguirá para a listagem de clientes.</li>
            </ol>
            <p>
              Para entrar depois, use o mesmo e-mail e senha na tela <strong>Entrar</strong>.
            </p>
            <div className="docs-callout">
              O cadastro usa e-mail e senha do Firebase Authentication. Se o cadastro estiver desativado, peça ao administrador
              do projeto para habilitar o provedor E-mail/Senha no Firebase Console.
            </div>
          </section>

          <section id="compartilhamento" className="docs-section">
            <h3>2. Compartilhar dados de um cliente</h3>
            <ol className="docs-list">
              <li>
                Peça à outra pessoa para criar uma conta na aplicação. O compartilhamento usa o UID da conta, não o e-mail
                nem a senha.
              </li>
              <li>
                Obtenha o UID dessa pessoa na lista de usuários do Firebase Authentication. Se você não tiver acesso ao
                Firebase Console, peça o UID ao administrador do projeto.
              </li>
              <li>Entre com a conta proprietária, abra o cliente e selecione <strong>Compartilhar dados</strong>.</li>
              <li>Cole o UID no campo <strong>UID do usuário</strong> e clique em <strong>Adicionar usuário</strong>.</li>
              <li>A pessoa convidada entra na própria conta e abre a listagem de clientes para acessar os dados compartilhados.</li>
            </ol>
            <p>
              O acesso é concedido ao cliente e aos dados relacionados a ele. Somente o proprietário do cliente pode
              adicionar ou remover usuários. Para revogar o acesso, use <strong>Remover acesso</strong> ao lado do UID.
            </p>
            <div className="docs-callout">
              Confira o UID antes de conceder acesso. Não compartilhe sua senha: cada pessoa deve usar sua própria conta.
            </div>
          </section>
        </article>
      </div>
    </section>
  )
}
