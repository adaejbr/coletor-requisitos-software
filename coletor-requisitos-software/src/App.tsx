import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import HomeTutoriaisPage from './pages/tutoriais/HomeTutoriaisPage'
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

function App() {
  return (
    <main className="app-shell">
      <Header />
      <Breadcrumbs />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute><HomePage /></ProtectedRoute>} />

        <Route element={<ProtectedRoute><HomeTutoriaisPage /></ProtectedRoute>} path="/tutoriais">
          <Route path="" element={<HomeTutoriaisPage />} />
          <Route path="funcionalidade-clientes" element={<TutorialFuncionalidadeClientesPage />} />
          <Route path="formularios-briefing/configuracao" element={<TutorialConfiguracaoFormulariosPage />} />
          <Route path="formularios-briefing/uso" element={<TutorialUsoFormulariosPage />} />
        </Route>

        <Route element={<ProtectedRoute><ConfiguracaoPage /></ProtectedRoute>} path="/configuracoes">
          <Route path="" element={<ConfiguracaoPage />} />
          <Route path="formularios" element={<FormulariosPage />} />
          <Route path="formularios/novo" element={<FormularioBriefingPage />} />
          <Route path="formularios/:idFormulario/editar" element={<FormularioBriefingPage />} />
        </Route>

        <Route element={<ProtectedRoute><ClientesPage /></ProtectedRoute>} path="/clientes">
          <Route path="" element={<ClientesPage />} />
          <Route path="novo" element={<NovoClientePage />} />
          <Route path=":clienteId">
            <Route index element={<DetalhesClientePage />} />
            <Route path="editar" element={<NovoClientePage />} />
            <Route path="aplicacoes">
              <Route path="nova" element={<NovaAplicacaoPage />} />
              <Route path=":aplicacaoId">
                <Route index element={<DetalhesAplicacaoPage />} />
                <Route path="briefing" element={<DetalhesAplicacaoBriefingPage />} />
                <Route path="calculadora" element={<CalculadoraPage />} />
                <Route path="editar" element={<NovaAplicacaoPage />} />
                <Route path="funcionalidades">
                  <Route path="nova" element={<NovaFuncionalidadePage />} />
                  <Route path=":funcionalidadeId">
                    <Route path="editar" element={<NovaFuncionalidadePage />} />
                    <Route path="visualizar" element={<VisualizarFuncionalidadePage />} />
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
