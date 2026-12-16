import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type FormCardProps = {
  children: ReactNode
  className?: string
} & Omit<ComponentPropsWithoutRef<'form'>, 'children' | 'className'>

export function FormCard({ children, className = '', ...props }: FormCardProps) {
  return (
    <form className={`bg-white border border-gray-200 rounded-xl p-5 shadow-sm grid gap-4 max-w-2xl ${className}`} {...props}>
      {children}
    </form>
  )
}
