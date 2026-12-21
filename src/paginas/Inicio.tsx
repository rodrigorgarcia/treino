import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { MetasDaSemana } from '../componentes/MetasDaSemana'
import { SugestaoInstalar } from '../componentes/SugestaoInstalar'
import { BotaoPrimario, Carregando, Cronometro, Erro, Pagina } from '../componentes/ui'
import { mensagemDeErro, useIniciarSessao, useSessaoAberta, useSessoesRecentes } from '../lib/api'
import { contarExercicios, dataCurta, formatarDuracao, haQuanto, horaCurta, minutosDoIntervalo } from '../lib/formato'
import { supabase } from '../lib/supabase'
import { useAgora } from '../lib/useAgora'

const SEIS_HORAS = 6 * 60 * 60_000

export default function Inicio() {
  const navigate = useNavigate()
  const aberta = useSessaoAberta()
  const recentes = useSessoesRecentes()
  const iniciar = useIniciarSessao()
  const agora = useAgora()
  const [recentesAbertas, setRecentesAbertas] = useState(false) // a lista começa fechada

  if (aberta.isPending) return <Carregando />
  const sessao = aberta.data
  const ultima = recentes.data?.[0]

  return (
    <Pagina>
      <div className="pt-[env(safe-area-inset-top)]">
        <h1 className="mt-4 mb-6 text-3xl font-bold">Treino</h1>
        <Erro>{(aberta.error || iniciar.error) && mensagemDeErro(aberta.error ?? iniciar.error)}</Erro>

        {sessao ? (
          <section className="mb-8 rounded-3xl border border-acento/30 bg-cartao p-5">
            <div className="mb-1 text-sm text-suave">
              {sessao.modalidade === 'programado' ? 'Treino programado em andamento' : 'Sessão em andamento'}
            </div>
            <div className="mb-4 text-2xl font-semibold">
              Desde {horaCurta(sessao.iniciada_em)} · <Cronometro desde={sessao.iniciada_em} />
            </div>
            {agora - Date.parse(sessao.iniciada_em) > SEIS_HORAS && (
              <p className="mb-4 rounded-xl bg-alerta/10 px-3 py-2 text-sm text-alerta">
                Aberta há mais de 6 horas. Esqueceu de encerrar?{' '}
                <button className="font-semibold underline" onClick={() => navigate('/sessao/encerrar')}>
                  Encerrar agora
                </button>
              </p>
            )}
            <BotaoPrimario onClick={() => navigate('/sessao')}>Continuar sessão</BotaoPrimario>
          </section>
        ) : (
          <section className="mb-8">
            <div className="grid grid-cols-2 gap-3">
              <button
                disabled={iniciar.isPending}
                onClick={() => iniciar.mutate({}, { onSuccess: () => navigate('/sessao') })}
                className="rounded-2xl bg-acento px-4 py-4 text-left text-acento-escuro active:opacity-80 disabled:opacity-50"
              >
                <span className="block text-sm">Treino</span>
                <span className="block text-2xl font-bold">Livre</span>
                <span className="mt-1 block text-sm opacity-75">escolhe na hora</span>
              </button>
              <button
                onClick={() => navigate('/montar')}
                className="rounded-2xl border border-acento/40 bg-cartao px-4 py-4 text-left active:bg-cartao-2"
              >
                <span className="block text-sm text-suave">Treino</span>
                <span className="block text-2xl font-bold text-acento">Programado</span>
                <span className="mt-1 block text-sm text-fraco">monta a lista antes</span>
              </button>
            </div>
            <Link
              to="/packs"
              className="mt-3 flex items-center gap-3 rounded-2xl border border-borda bg-cartao px-4 py-3 active:bg-cartao-2"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Packs de treino</span>
                <span className="block text-sm text-fraco">um toque e o treino programado já começa</span>
              </span>
              <span className="text-2xl text-fraco">›</span>
            </Link>
            {ultima && (
              <p className="mt-3 text-center text-sm text-suave">
                Último treino {haQuanto(ultima.iniciada_em)} · {ultima.titulo ?? 'sem título'}
              </p>
            )}
          </section>
        )}

        <SugestaoInstalar />

        <MetasDaSemana />

        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            aria-expanded={recentesAbertas}
            onClick={() => setRecentesAbertas((a) => !a)}
            className="-my-2 flex items-center gap-2 py-2 text-xs font-medium tracking-wider text-fraco uppercase"
          >
            Sessões recentes
            <span aria-hidden className={`inline-block text-base leading-none transition-transform ${recentesAbertas ? 'rotate-90' : ''}`}>
              ›
            </span>
          </button>
          <Link to="/sessoes" className="text-sm font-medium text-acento">
            Ver todas
          </Link>
        </div>
        {recentesAbertas && recentes.isPending && <p className="text-fraco">Carregando…</p>}
        {recentesAbertas && (
          <ul className="divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-cartao" data-testid="recentes">
            {recentes.data?.map((s) => {
              const minutos = minutosDoIntervalo(s.duracao)
              return (
                <li key={s.id}>
                  <Link to={`/sessoes/${s.id}`} className="block px-4 py-3 active:bg-cartao-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-medium">{s.titulo ?? 'Sessão'}</span>
                      <span className="shrink-0 text-sm text-suave tabular-nums">{dataCurta(s.iniciada_em)}</span>
                    </div>
                    <div className="text-sm text-fraco">
                      {contarExercicios(s.n_exercicios)}{minutos > 0 && ` · ${formatarDuracao(minutos)}`}
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        <Link
          to="/exercicios"
          className="mt-4 block rounded-2xl border border-borda bg-cartao px-4 py-3 text-center font-medium active:bg-cartao-2"
        >
          Exercícios e evolução
        </Link>
        <Link
          to="/exercicios/relatorio"
          className="mt-3 block rounded-2xl border border-borda bg-cartao px-4 py-3 text-center font-medium active:bg-cartao-2"
        >
          Relatório de carga e repetições
        </Link>

        <button onClick={() => supabase.auth.signOut()} className="mt-10 w-full py-3 text-sm text-fraco">
          Sair
        </button>
      </div>
    </Pagina>
  )
}
