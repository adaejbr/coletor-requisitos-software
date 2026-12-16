import { ButtonLink } from '@/components/buttons'
import '../formularios-briefing/TutorialBriefingPage.css'

const sections = [
  { id: 'calculo', label: 'Calcular preço' },
]

export default function TutorialCalculoPage() {
  return (
    <section className="page tutorial-page">
      <div className="page-header tutorial-header">
        <div>
          <p className="eyebrow">Documentação</p>
          <h1>Cálculo de preços</h1>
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
            <h2>Utilizar dados já cadastrados do cliente para calcular preços</h2>
            <p>
              Siga este guia para estimar custos de uma aplicação para seus clientes.
            </p>
          </header>

          <section id="calculo" className="docs-section">
            <h3>1. Estimar o preço de uma aplicação</h3>
            <ol className="docs-list">
              <li>Abra um cliente e selecione a aplicação que deseja estimar.</li>
              <li>Clique em <strong>Calculadora</strong> na tela de detalhes da aplicação.</li>
              <li>
                Informe a meta de faturamento e o período dessa meta, o valor da hora técnica, a cotação do dólar,
                a tecnologia, a complexidade e as datas de início e término.
              </li>
              <li>Clique em <strong>Calcular preço</strong> para ver o resultado.</li>
            </ol>
            <p>
              A calculadora multiplica as horas mensais da complexidade pela soma de funcionalidades e entidades únicas,
              depois ajusta pela duração do projeto. Entidades com o mesmo nome contam uma vez. O preço total soma desenvolvimento,
              hospedagem convertida pela cotação do dólar e a parcela da meta de faturamento proporcional ao projeto.
              Também mostra uma mensalidade estimada de hospedagem e manutenção.
            </p>
            <ul className="docs-list">
              <li>Use <strong>Atualizar PTAX</strong> para buscar a cotação automaticamente. Se a busca falhar, informe a cotação manualmente.</li>
              <li>Revise os valores sugeridos no formulário antes de calcular; eles podem não representar seu projeto.</li>
              <li>Selecione <strong>Salvar cálculo</strong> no resultado para guardar a estimativa no histórico da aplicação.</li>
            </ul>
            <div className="docs-callout">
              O resultado é uma estimativa baseada nos dados informados. Confira premissas, valores de tecnologia e horas
              antes de usar o preço em uma proposta.
            </div>
          </section>
        </article>
      </div>
    </section>
  )
}
