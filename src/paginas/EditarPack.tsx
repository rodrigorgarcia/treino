import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Cabecalho, Campo, Carregando, Pagina } from '../componentes/ui'
import { useCatalogo, useExcluirPack, usePacks, useSalvarPack } from '../lib/api'
import { CAMPO } from '../lib/estilos'
import type { ItemCatalogo, Pack } from '../lib/tipos'
import { Escolher } from './MontarTreino'

// Criar (/packs/novo) ou editar (/packs/:id) um pack: o nome e os exercícios, na ordem.
export default function EditarPack() {
  const { id } = useParams()
  const packs = usePacks()
  const catalogo = useCatalogo()

  if (packs.isPending || catalogo.isPending) return <Carregando />
  const pack = id ? packs.data?.find((p) => p.id === id) : undefined
  if (id && !pack) {
    return (
      <>
        <Cabecalho voltar="/packs" voltarNoHistorico titulo="Pack" />
        <Pagina>
          <p className="text-fraco">Pack não encontrado.</p>
        </Pagina>
      </>
    )
  }
  return <FormPack key={id ?? 'novo'} pack={pack} catalogo={catalogo.data ?? []} />
}

function FormPack({ pack, catalogo }: { pack?: Pack; catalogo: ItemCatalogo[] }) {
  const navigate = useNavigate()
  const salvar = useSalvarPack()
  const excluir = useExcluirPack()
  const [nome, setNome] = useState(pack?.nome ?? '')

  // Ao editar, os exercícios do pack já vêm marcados, na ordem (arquivados inclusive: continuam no pack).
  const porId = new Map(catalogo.map((e) => [e.id, e]))
  const iniciais = (pack?.pack_exercicios ?? []).flatMap((p) => porId.get(p.exercicio_id) ?? [])

  function apagar() {
    if (!pack || !window.confirm(`Excluir o pack “${pack.nome}”? Os exercícios e os treinos já feitos continuam.`)) return
    excluir.mutate(pack.id, { onSuccess: () => navigate('/packs', { replace: true }) })
  }

  return (
    <Escolher
      titulo={pack ? 'Editar pack' : 'Novo pack'}
      voltar="/packs"
      botao="Salvar pack"
      iniciais={iniciais}
      podeConfirmar={nome.trim() !== ''}
      ocupado={salvar.isPending || excluir.isPending}
      erro={salvar.error ?? excluir.error}
      direita={
        pack && (
          <button onClick={apagar} disabled={excluir.isPending} className="h-10 rounded-xl px-3 font-medium text-perigo disabled:opacity-50">
            Excluir
          </button>
        )
      }
      topo={
        <div className="mb-4">
          <Campo rotulo="Nome do pack">
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoFocus={!pack}
              className={CAMPO}
              placeholder="Ex.: Superiores A"
            />
          </Campo>
        </div>
      }
      onConfirmar={(ids) =>
        salvar.mutate({ id: pack?.id, nome: nome.trim(), exercicios: ids }, { onSuccess: () => navigate('/packs', { replace: true }) })
      }
    />
  )
}
