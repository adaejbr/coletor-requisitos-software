import type { ComponentPropsWithoutRef, ReactNode } from 'react'

type DetailCardProps = {
  children: ReactNode
  className?: string
} & Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'className'>

export function DetailCard({ children, className = '', ...props }: DetailCardProps) {
  return (
    <div className={`grid gap-3.5 ${className}`} {...props}>
      {children}
    </div>
  )
}
