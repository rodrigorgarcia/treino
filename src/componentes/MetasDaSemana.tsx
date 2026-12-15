import { Link } from 'react-router'
import { mensagemDeErro, useCatalogo, useMetas, useSeriesDaSemana } from '../lib/api'
import { semanaAtual } from '../lib/relatorio'

const PREENCHIDO = 'var(--color-grafico)'
// Trilho da barra: um passo mais apagado da mesma cor, para a barra inteira ler como "meta".
const TRILHO = 'color-mix(in oklab, var(--color-grafico) 22%, var(--color-cartao))'

// Séries feitas na semana (segunda a domingo, contando o treino em andamento) contra a meta de
// cada grupo: uma linha por grupo com meta, na ordem do catálogo, com a barra e "feito/meta".
export function MetasDaSemana() {
  const semana = semanaAtual()
  const metas = useMetas()
  const catalogo = useCatalogo()
  const series = useSeriesDaSemana(semana.inicio)

  const erro = metas.error ?? catalogo.error ?? series.error
  const carregando = metas.isPending || catalogo.isPending || series.isPending

  const grupoDe = new Map((catalogo.data ?? []).map((e) => [e.id, e.grupo_id]))
  const feitas = new Map<string, number>()
  for (const x of series.data ?? []) {
    const g = grupoDe.get(x.exercicio_id)
    if (g) feitas.set(g, (feitas.get(g) ?? 0) + x.n_series)
  }
  const grupos = (metas.data ?? []).filter((g) => g.regiao !== 'cardio')
  const linhas = grupos.filter((g) => (g.meta_series_semana ?? 0) > 0).map((g) => ({ ...g, meta: g.meta_series_semana!, feito: feitas.get(g.id) ?? 0 }))
  const semMeta = grupos.filter((g) => !g.meta_series_semana && feitas.get(g.id))
  const totalMeta = linhas.reduce((t, l) => t + l.meta, 0)
  const totalFeito = linhas.reduce((t, l) => t + l.feito, 0)

  return (
    <section className="mb-8 rounded-2xl border border-borda bg-cartao p-4" data-testid="metas">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="font-medium">Séries da semana</div>
          <div className="text-xs text-fraco tabular-nums">{semana.rotulo}</div>
        </div>
        <Link to="/metas" className="text-sm font-medium text-acento">
          Editar metas
        </Link>
      </div>

      {erro ? (
        <p className="text-sm text-perigo">{mensagemDeErro(erro)}</p>
      ) : carregando ? (
        <p className="text-sm text-fraco">Carregando…</p>
      ) : linhas.length === 0 ? (
        <p className="text-sm text-fraco">
          Nenhuma meta definida.{' '}
          <Link to="/metas" className="text-acento underline underline-offset-2">
            Definir metas
          </Link>
        </p>
      ) : (
        <>
          <div className="mb-3 text-sm text-suave" data-testid="metas-total">
            <span className="text-2xl font-semibold text-texto tabular-nums">{totalFeito}</span> de {totalMeta} séries
          </div>
          <ul className="space-y-2.5">
            {linhas.map((l) => {
              const excesso = l.feito - l.meta
              return (
                <li
                  key={l.id}
                  aria-label={`${l.nome}: ${l.feito} de ${l.meta} séries`}
                  className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm"
                >
                  <span className="truncate">{l.nome}</span>
                  <div className="h-2 overflow-hidden rounded-full" style={{ background: TRILHO }} aria-hidden>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, (l.feito / l.meta) * 100)}%`, background: PREENCHIDO }} />
                  </div>
                  <span className="text-right text-suave tabular-nums">
                    {l.feito}/{l.meta}
                    {excesso > 0 && <span className="text-fraco"> +{excesso}</span>}
                  </span>
                </li>
              )
            })}
          </ul>
          {semMeta.length > 0 && (
            <p className="mt-3 text-xs text-fraco">
              Sem meta: {semMeta.map((g) => `${g.nome} ${feitas.get(g.id)}`).join(' · ')}
            </p>
          )}
        </>
      )}
    </section>
  )
}
