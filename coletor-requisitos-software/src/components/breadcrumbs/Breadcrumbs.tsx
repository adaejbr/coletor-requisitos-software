import { Link, useLocation } from 'react-router-dom'
import { buildBreadcrumbs } from '../../config/breadcrumbs'

export function Breadcrumbs() {
  const location = useLocation()
  const items = buildBreadcrumbs(location.pathname)

  if (items.length === 1 && items[0].to === '/') {
    return null
  }

  return (
    <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto mb-5">
      <ol className="flex flex-wrap items-center gap-2 list-none p-0 m-0 text-sm text-gray-500">
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1

          return (
            <li key={`${item.to}-${index}`} className="flex items-center">
              {!isCurrent ? (
                <>
                  <Link to={item.to} className="text-blue-600 hover:text-blue-700 no-underline">
                    {item.label}
                  </Link>
                  <span aria-hidden="true" className="mx-2 text-gray-400">/</span>
                </>
              ) : (
                <span aria-current="page" className="font-medium text-gray-900">
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
