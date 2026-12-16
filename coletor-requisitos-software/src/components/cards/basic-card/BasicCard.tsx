/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ElementType, ReactNode } from 'react'

type BasicCardProps = {
  children: ReactNode
  className?: string
  as?: ElementType
} & Record<string, any>

export function BasicCard({
  children,
  className = '',
  as: Component = 'article',
  ...props
}: BasicCardProps) {
  return (
    <Component 
      className={`bg-white border border-gray-200 rounded-xl p-5 shadow-sm ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}

