import { BasicCard } from '..'
import { ButtonLink } from '../../buttons'

type CardHomeProps = {
    icon: React.ReactNode
    title: string
    description: string
    linkTo: string
    linkText: string
}

export function CardHome({ icon, title, description, linkTo, linkText }: CardHomeProps) {
    return (
        <BasicCard className="grid gap-4.5">
          <div className="grid place-items-center w-14 h-14 rounded-xl bg-blue-50 text-3xl">{icon}</div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <p className="text-gray-500">{description}</p>
          </div>
          <ButtonLink to={linkTo} variant="primary" className="w-fit">
            {linkText}
          </ButtonLink>
        </BasicCard>
    )
}