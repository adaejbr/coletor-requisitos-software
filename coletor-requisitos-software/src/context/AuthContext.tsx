import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  type User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type AuthError,
} from 'firebase/auth'
import { firebaseAuth } from '../config/firebase'

interface AuthContextType {
  user: User | null
  loading: boolean
  error: string | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (currentUser) => {
      setUser(currentUser)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const handleAuthError = (err: AuthError): string => {
    switch (err.code) {
      case 'auth/user-not-found':
        return 'Usuário não encontrado.'
      case 'auth/wrong-password':
        return 'Senha incorreta.'
      case 'auth/email-already-in-use':
        return 'Este e-mail já está cadastrado.'
      case 'auth/weak-password':
        return 'A senha deve ter pelo menos 6 caracteres.'
      case 'auth/invalid-email':
        return 'E-mail inválido.'
      case 'auth/too-many-requests':
        return 'Muitas tentativas. Tente novamente mais tarde.'
      case 'auth/network-request-failed':
        return 'Erro de rede. Verifique sua conexão.'
      default:
        return err.message
    }
  }

  const login = async (email: string, password: string) => {
    setError(null)
    try {
      await signInWithEmailAndPassword(firebaseAuth, email, password)
    } catch (err) {
      setError(handleAuthError(err as AuthError))
      throw err
    }
  }

  const register = async (email: string, password: string) => {
    setError(null)
    try {
      await createUserWithEmailAndPassword(firebaseAuth, email, password)
    } catch (err) {
      setError(handleAuthError(err as AuthError))
      throw err
    }
  }

  const logout = async () => {
    setError(null)
    try {
      await signOut(firebaseAuth)
    } catch (err) {
      setError((err as AuthError).message)
      throw err
    }
  }

  const clearError = () => setError(null)

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout, clearError }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider')
  }
  return context
}