import type { LinkProps } from 'react-router-dom'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export type ButtonLinkVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

type ButtonLinkProps = LinkProps & {
  children: ReactNode
  variant?: ButtonLinkVariant
  className?: string
}

const variantStyles: Record<ButtonLinkVariant, string> = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
  secondary: 'bg-blue-50 text-blue-800 hover:bg-blue-100 focus:ring-blue-500',
  ghost: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-500',
  danger: 'bg-red-50 text-red-800 hover:bg-red-100 focus:ring-red-500',
}

export function ButtonLink({ children, variant = 'primary', className = '', ...props }: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={`
        inline-flex items-center justify-center px-4 py-2.5 rounded-lg font-semibold text-sm
        transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2
        ${variantStyles[variant]}
        ${className}
      `}
    >
      {children}
    </Link>
  )
}
