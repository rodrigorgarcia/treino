import { Link, useNavigate } from 'react-router'
import { BotaoSecundario, Cabecalho, Carregando, Erro, Pagina } from '../componentes/ui'
import { mensagemDeErro, useCatalogo, useIniciarSessao, usePacks, useSessaoAberta } from '../lib/api'
import { contarExercicios } from '../lib/formato'
import type { ItemCatalogo, Pack } from '../lib/tipos'

// Os exercícios do pack que entram no treino, na ordem: os arquivados (e os que não estão mais no
// catálogo) ficam de fora.
function exerciciosDoPack(pack: Pack, catalogo: ItemCatalogo[]): ItemCatalogo[] {
  const porId = new Map(catalogo.map((e) => [e.id, e]))
  return pack.pack_exercicios.flatMap((p) => {
    const ex = porId.get(p.exercicio_id)
    return ex && !ex.arquivado ? [ex] : []
  })
}

// Packs de treino: tocar num pack começa na hora um treino programado com os exercícios dele.
export default function Packs() {
  const navigate = useNavigate()
  const packs = usePacks()
  const catalogo = useCatalogo()
  const aberta = useSessaoAberta()
  const iniciar = useIniciarSessao()

  const carregando = packs.isPending || catalogo.isPending || aberta.isPending
  const erro = packs.error ?? catalogo.error ?? iniciar.error
  const emAndamento = !!aberta.data

  function comecar(pack: Pack, exercicios: ItemCatalogo[]) {
    iniciar.mutate(
      { plano: exercicios.map((e) => e.id), titulo: pack.nome },
      { onSuccess: () => navigate('/sessao', { replace: true }) },
    )
  }

  return (
    <>
      <Cabecalho voltar="/" voltarNoHistorico titulo="Packs de treino" />
      <Pagina>
        <p className="-mt-1 mb-4 text-sm text-suave">Tocar num pack começa o treino programado com os exercícios dele.</p>
        <Erro>{erro && mensagemDeErro(erro)}</Erro>
        {emAndamento && (
          <p className="mb-4 rounded-xl border border-alerta/40 bg-alerta/10 px-3 py-2 text-sm text-alerta">
            Você tem um treino em andamento.{' '}
            <Link to="/sessao" className="font-semibold underline underline-offset-2">
              Continuar
            </Link>
          </p>
        )}
        {carregando ? (
          <Carregando />
        ) : (
          <>
            {packs.data?.length === 0 && (
              <p className="mb-4 text-fraco">Nenhum pack ainda. Crie um com os exercícios que você costuma fazer juntos.</p>
            )}
            {!!packs.data?.length && (
              <ul className="mb-4 divide-y divide-borda overflow-hidden rounded-2xl border border-borda bg-cartao" data-testid="packs">
                {packs.data.map((pack) => {
                  const exercicios = exerciciosDoPack(pack, catalogo.data ?? [])
                  const fora = pack.pack_exercicios.length - exercicios.length
                  return (
                    <li key={pack.id} className="flex items-stretch">
                      <button
                        type="button"
                        disabled={emAndamento || exercicios.length === 0 || iniciar.isPending}
                        onClick={() => comecar(pack, exercicios)}
                        className="min-w-0 flex-1 px-4 py-3 text-left active:bg-cartao-2 disabled:opacity-60"
                      >
                        <div className="truncate font-medium">{pack.nome}</div>
                        <div className="truncate text-sm text-fraco">
                          {contarExercicios(exercicios.length)}
                          {exercicios.length > 0 && ` · ${exercicios.map((e) => e.nome).join(', ')}`}
                        </div>
                        {fora > 0 && (
                          <div className="text-xs text-fraco">
                            {fora === 1 ? '1 arquivado fica de fora' : `${fora} arquivados ficam de fora`}
                          </div>
                        )}
                      </button>
                      <Link
                        to={`/packs/${pack.id}`}
                        aria-label={`Editar ${pack.nome}`}
                        className="flex shrink-0 items-center border-l border-borda px-4 text-sm text-fraco active:bg-cartao-2"
                      >
                        editar
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
            <BotaoSecundario className="w-full" onClick={() => navigate('/packs/novo')}>
              + Novo pack
            </BotaoSecundario>
          </>
        )}
      </Pagina>
    </>
  )
}
