import type { Entidade } from "@/types";

export function CardEntity({ entidade, getNomeEntidadeRelacionada }: { entidade: Entidade, getNomeEntidadeRelacionada: (entidadeId?: string, nome?: string) => string }) {
    return (
        <article key={entidade.id} className="border border-gray-200 rounded-xl bg-gradient-to-b from-white to-gray-50 shadow-sm overflow-hidden">
            <header className="px-4 py-3.5 bg-blue-50 border-b border-gray-200 text-lg font-bold text-gray-900">
                {entidade.nome}
            </header>

            <div className="px-3.5 py-3.5 grid gap-2.5">
                {entidade.campos.map((campo) => (
                    <div key={`${entidade.id}-${campo}`} className="px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-sm text-slate-600">
                        {campo}
                    </div>
                ))}

                {entidade.relacionamentos.length > 0 && (
                    <div className="grid gap-2 mt-2 pt-2 border-t border-gray-200">
                        {entidade.relacionamentos.map((relacionamento) => (
                            <div key={`${entidade.id}-${relacionamento.entidadeDestinoId ?? relacionamento.entidadeDestino}`} className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-gray-100 text-sm text-gray-700">
                                <span className="font-bold text-blue-600">→</span>
                                <span>{getNomeEntidadeRelacionada(relacionamento.entidadeDestinoId, relacionamento.entidadeDestino)}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </article>
    )
}