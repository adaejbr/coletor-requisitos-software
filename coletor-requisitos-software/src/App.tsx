import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import HomeTutoriaisPage from './pages/tutoriais/HomeTutoriaisPage'
import TutorialContaCompartilhamentoPage from './pages/tutoriais/conta-compartilhamento/TutorialContaCompartilhamentoPage'
import TutorialFuncionalidadeClientesPage from './pages/tutoriais/funcionalidade-clientes/TutorialFuncionalidadeClientesPage'
import TutorialConfiguracaoFormulariosPage from './pages/tutoriais/formularios-briefing/TutorialConfiguracaoFormulariosPage'
import TutorialUsoFormulariosPage from './pages/tutoriais/formularios-briefing/TutorialUsoFormulariosPage'
import ClientesPage from './pages/clientes/ClientesPage'
import DetalhesAplicacaoPage from './pages/clientes/aplicacoes/VisualizarAplicacaoPage'
import DetalhesAplicacaoBriefingPage from './pages/clientes/aplicacoes/VisualizarAplicacaoBriefingPage'
import CalculadoraPage from './pages/clientes/aplicacoes/CalculadoraPage'
import DetalhesClientePage from './pages/clientes/VisualizarClientePage'
import NovaAplicacaoPage from './pages/clientes/aplicacoes/ControleAplicacaoPage'
import NovaFuncionalidadePage from './pages/clientes/funcionalidades/ControleFuncionalidadePage'
import NovoClientePage from './pages/clientes/ControleClientePage'
import VisualizarFuncionalidadePage from './pages/clientes/funcionalidades/VisualizarFuncionalidadePage'
import FormularioBriefingPage from './pages/configuracoes/formularios/FormularioBriefingPage'
import FormulariosPage from './pages/configuracoes/formularios/FormulariosPage'
import { LoginPage } from './pages/auth/LoginPage'
import { Header } from './components/header/Header'
import { Breadcrumbs } from './components/breadcrumbs/Breadcrumbs'
import ConfiguracaoPage from './pages/configuracoes/ConfiguracaoPage'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import TutorialCalculoPage from './pages/tutoriais/funcionalidade-calculo/TutorialCalculoPage'

function App() {
  return (
    <main className="app-shell">
      <Header />
      <Breadcrumbs />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />

        /** Tutoriais serão rotas públicas, acessíveis a todos os usuários */
        <Route path="/tutoriais">
          <Route index element={<HomeTutoriaisPage />} />
          <Route path="funcionalidade-calculo" element={<TutorialCalculoPage />} />
          <Route path="conta-compartilhamento" element={<TutorialContaCompartilhamentoPage />} />
          <Route path="funcionalidade-clientes" element={<TutorialFuncionalidadeClientesPage />} />
          <Route path="formularios-briefing/configuracao" element={<TutorialConfiguracaoFormulariosPage />} />
          <Route path="formularios-briefing/uso" element={<TutorialUsoFormulariosPage />} />
        </Route>

        <Route path="/configuracoes">
          <Route index element={<ProtectedRoute><ConfiguracaoPage /></ProtectedRoute>} />
          <Route path="formularios" element={<ProtectedRoute><FormulariosPage /></ProtectedRoute>} />
          <Route path="formularios/novo" element={<ProtectedRoute><FormularioBriefingPage /></ProtectedRoute>} />
          <Route path="formularios/:idFormulario/editar" element={<ProtectedRoute><FormularioBriefingPage /></ProtectedRoute>} />
        </Route>

        <Route path="/clientes">
          <Route index element={<ProtectedRoute><ClientesPage /></ProtectedRoute>} />
          <Route path="novo" element={<ProtectedRoute><NovoClientePage /></ProtectedRoute>} />
          <Route path=":clienteId">
            <Route index element={<ProtectedRoute><DetalhesClientePage /></ProtectedRoute>} />
            <Route path="editar" element={<ProtectedRoute><NovoClientePage /></ProtectedRoute>} />
            <Route path="aplicacoes">
              <Route path="nova" element={<ProtectedRoute><NovaAplicacaoPage /></ProtectedRoute>} />
              <Route path=":aplicacaoId">
                <Route index element={<ProtectedRoute><DetalhesAplicacaoPage /></ProtectedRoute>} />
                <Route path="briefing" element={<ProtectedRoute><DetalhesAplicacaoBriefingPage /></ProtectedRoute>} />
                <Route path="calculadora" element={<ProtectedRoute><CalculadoraPage /></ProtectedRoute>} />
                <Route path="editar" element={<ProtectedRoute><NovaAplicacaoPage /></ProtectedRoute>} />
                <Route path="funcionalidades">
                  <Route path="nova" element={<ProtectedRoute><NovaFuncionalidadePage /></ProtectedRoute>} />
                  <Route path=":funcionalidadeId">
                    <Route path="editar" element={<ProtectedRoute><NovaFuncionalidadePage /></ProtectedRoute>} />
                    <Route path="visualizar" element={<ProtectedRoute><VisualizarFuncionalidadePage /></ProtectedRoute>} />
                  </Route>
                </Route>
              </Route>
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/clientes" replace />} />
      </Routes>
    </main>
  )
}

export default App
