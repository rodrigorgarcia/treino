import { useState } from 'react'
import { BotaoPrimario, Cabecalho, Carregando, Erro, Pagina } from '../componentes/ui'
import { mensagemDeErro, useMetas, useSalvarMetas } from '../lib/api'
import type { GrupoComMeta } from '../lib/tipos'
import { useVoltar } from '../lib/useVoltar'

// Meta semanal de séries de cada grupo (cardio fica de fora). Vazio ou 0 = sem meta.
export default function Metas() {
  const metas = useMetas()
  return (
    <>
      <Cabecalho voltar="/" voltarNoHistorico titulo="Metas semanais" />
      <Pagina>
        <Erro>{metas.error && mensagemDeErro(metas.error)}</Erro>
        {metas.isPending ? <Carregando /> : metas.data && <FormMetas grupos={metas.data.filter((g) => g.regiao !== 'cardio')} />}
      </Pagina>
    </>
  )
}

const lerMeta = (texto: string): number | null | undefined => {
  if (texto.trim() === '') return null
  const n = Number(texto)
  return Number.isInteger(n) && n >= 0 && n <= 99 ? n || null : undefined // undefined = inválido
}

function FormMetas({ grupos }: { grupos: GrupoComMeta[] }) {
  const voltar = useVoltar()
  const salvar = useSalvarMetas()
  const [valores, setValores] = useState<Record<string, string>>(() =>
    Object.fromEntries(grupos.map((g) => [g.id, g.meta_series_semana ? String(g.meta_series_semana) : ''])),
  )

  const lidos = grupos.map((g) => ({ g, meta: lerMeta(valores[g.id]) }))
  const invalido = lidos.some((l) => l.meta === undefined)
  const mudados = lidos.filter((l) => l.meta !== undefined && l.meta !== (l.g.meta_series_semana || null))
  const total = lidos.reduce((t, l) => t + (l.meta ?? 0), 0)

  function mudar(id: string, texto: string) {
    setValores((v) => ({ ...v, [id]: texto.replace(/\D/g, '').slice(0, 2) }))
  }
  function somar(id: string, delta: number) {
    const atual = lerMeta(valores[id]) ?? 0
    mudar(id, String(Math.max(0, Math.min(99, atual + delta)) || ''))
  }

  return (
    <>
      <p className="-mt-1 mb-4 text-sm text-suave">
        Séries por semana (segunda a domingo) em cada grupo. Em branco ou 0, o grupo fica sem meta.
      </p>
      <Erro>{salvar.error && mensagemDeErro(salvar.error)}</Erro>
      <ul className="mb-4 divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-cartao">
        {grupos.map((g) => (
          <li key={g.id} className="flex items-center gap-3 px-4 py-2">
            <span className="min-w-0 flex-1 truncate">{g.nome}</span>
            <button
              type="button"
              aria-label={`Menos uma série em ${g.nome}`}
              onClick={() => somar(g.id, -1)}
              className="grid h-10 w-10 place-items-center rounded-xl bg-cartao-2 text-xl active:opacity-70"
            >
              −
            </button>
            <input
              inputMode="numeric"
              aria-label={`Meta de ${g.nome}`}
              value={valores[g.id]}
              onChange={(e) => mudar(g.id, e.target.value)}
              placeholder="—"
              className="h-10 w-12 rounded-xl border border-borda bg-fundo text-center text-lg font-semibold tabular-nums outline-none focus:border-acento"
            />
            <button
              type="button"
              aria-label={`Mais uma série em ${g.nome}`}
              onClick={() => somar(g.id, 1)}
              className="grid h-10 w-10 place-items-center rounded-xl bg-cartao-2 text-xl active:opacity-70"
            >
              +
            </button>
          </li>
        ))}
      </ul>
      <p className="mb-4 text-center text-suave" data-testid="total-metas">
        Total: <span className="font-semibold text-texto tabular-nums">{total}</span> séries por semana
      </p>
      <BotaoPrimario
        disabled={invalido || mudados.length === 0 || salvar.isPending}
        onClick={() => salvar.mutate(mudados.map((l) => ({ id: l.g.id, meta: l.meta ?? null })), { onSuccess: () => voltar('/') })}
      >
        Salvar metas
      </BotaoPrimario>
    </>
  )
}
