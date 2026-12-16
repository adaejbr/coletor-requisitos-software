import { NavLink, useNavigate } from "react-router-dom"
import { useAuth } from "../../context/AuthContext"

export function Header() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = async () => {
        await logout()
        navigate('/login')
    }

    return(
        <header className="flex items-center justify-between gap-4 max-w-7xl mx-auto mb-4 px-4 py-3 border border-gray-200 rounded-xl bg-white/80 backdrop-blur-sm shadow-lg">
            <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white text-xs font-bold">CR</span>
                <div>
                    <p className="text-xs tracking-widest uppercase text-gray-500">Coletor</p>
                    <strong className="text-gray-900">Requisitos</strong>
                </div>
            </div>

            <nav className="flex items-center gap-2" aria-label="Navegação principal">
                <NavLink to="/" className={({ isActive }) => `px-3 py-2 rounded-lg font-semibold transition-colors ${isActive ? 'bg-blue-50 text-blue-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Início
                </NavLink>
                <NavLink to="/clientes" className={({ isActive }) => `px-3 py-2 rounded-lg font-semibold transition-colors ${isActive ? 'bg-blue-50 text-blue-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Clientes
                </NavLink>
                <NavLink to="/configuracoes" className={({ isActive }) => `px-3 py-2 rounded-lg font-semibold transition-colors ${isActive ? 'bg-blue-50 text-blue-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Configuração
                </NavLink>
                <NavLink to="/tutoriais" className={({ isActive }) => `px-3 py-2 rounded-lg font-semibold transition-colors ${isActive ? 'bg-blue-50 text-blue-800' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}>
                    Tutoriais
                </NavLink>
            </nav>

            {user && (
                <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                    <span className="text-sm text-gray-500 max-w-[180px] truncate">{user.email}</span>
                    <button onClick={handleLogout} className="px-3 py-2 text-sm font-medium text-gray-500 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 hover:border-blue-500 hover:text-blue-600 transition-colors">Sair</button>
                </div>
            )}
        </header>
    )
}
