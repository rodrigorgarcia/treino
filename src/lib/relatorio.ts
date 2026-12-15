// Relatório de todas as séries de força somadas por semana ou por mês, de todos os grupos e de
// cada grupo (categoria). Carga: a de cada série, somada; kg/lado conta em dobro (os dois lados),
// +kg como anotado, peso corporal sem carga. Repetições como anotadas. Cardio fica de fora.

import { diaLocal } from './formato'
import type { TipoExercicio } from './tipos'

export type Periodo = 'semana' | 'mes'

// Uma execução de exercício (v_execucoes), só com o que o relatório usa.
export interface ExecucaoRelatorio {
  sessao_id: string
  exercicio_id: string
  sessao_iniciada_em: string
  reps: (number | null)[]
  cargas_kg: (number | null)[]
}

// O que o relatório usa de cada exercício do catálogo. O exercício conta no grupo em que está hoje.
export interface ExercicioRelatorio {
  tipo: TipoExercicio
  grupo: string // "Ombros"
  ordem: number // ordem do grupo no catálogo
}

interface Soma {
  reps: number
  carga: number // kg
  series: number
}

export interface TotalGrupo extends Soma {
  grupo: string
}

export interface Total extends Soma {
  chave: string // "2026-11-09" (segunda-feira da semana) ou "2026-11"
  curto: string // eixo do gráfico: "09/11" ou "nov/26"
  rotulo: string // lista: "seg 09/11 a dom 15/11" ou "Novembro de 2026"
  treinos: number
  grupos: TotalGrupo[] // os grupos treinados no período, na ordem do catálogo
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

// Datas do relatório são dias do calendário ("AAAA-MM-DD"), tratados ao meio-dia UTC para as
// contas de dia não escorregarem.
const dia = (texto: string) => new Date(`${texto}T12:00:00Z`)
const texto = (d: Date) => d.toISOString().slice(0, 10)
const ddmm = (d: Date) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`

function chaveDoDia(d: string, periodo: Periodo): string {
  if (periodo === 'mes') return d.slice(0, 7)
  const data = dia(d)
  data.setUTCDate(data.getUTCDate() - ((data.getUTCDay() + 6) % 7)) // volta até a segunda-feira
  return texto(data)
}

function proxima(chave: string, periodo: Periodo): string {
  if (periodo === 'semana') {
    const data = dia(chave)
    data.setUTCDate(data.getUTCDate() + 7)
    return texto(data)
  }
  const [a, m] = chave.split('-').map(Number)
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`
}

// A semana de hoje (segunda a domingo, no fuso de SP): a segunda-feira e o rótulo da lista.
export function semanaAtual(hoje = new Date()): { inicio: string; rotulo: string } {
  const inicio = chaveDoDia(diaLocal(hoje), 'semana')
  return { inicio, rotulo: rotulos(inicio, 'semana').rotulo }
}

function rotulos(chave: string, periodo: Periodo): Pick<Total, 'curto' | 'rotulo'> {
  if (periodo === 'semana') {
    const inicio = dia(chave)
    const fim = dia(chave)
    fim.setUTCDate(fim.getUTCDate() + 6)
    return { curto: ddmm(inicio), rotulo: `seg ${ddmm(inicio)} a dom ${ddmm(fim)}` }
  }
  const [a, m] = chave.split('-').map(Number)
  const longo = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  return { curto: `${MESES[m - 1]}/${String(a).slice(2)}`, rotulo: longo.charAt(0).toUpperCase() + longo.slice(1) }
}

// Carga que a série soma no relatório.
function cargaDaSerie(kg: number | null, tipo: TipoExercicio): number {
  if (kg === null || tipo === 'peso_corporal') return 0
  return tipo === 'carga_por_lado' ? kg * 2 : kg
}

const somaVazia = (): Soma => ({ reps: 0, carga: 0, series: 0 })
const centavos = (kg: number) => Math.round(kg * 100) / 100 // soma de decimais sem resto de ponto flutuante

// Totais em ordem cronológica, da primeira semana (ou mês) com treino até a atual, incluindo
// as vazias no meio, para o gráfico mostrar o tempo de verdade.
export function totaisPorPeriodo(
  execs: ExecucaoRelatorio[],
  exercicios: Map<string, ExercicioRelatorio>,
  periodo: Periodo,
  hoje = new Date(),
): Total[] {
  const porChave = new Map<string, { total: Soma; sessoes: Set<string>; grupos: Map<string, Soma & { ordem: number }> }>()
  for (const x of execs) {
    const ex = exercicios.get(x.exercicio_id)
    if (!ex || ex.tipo === 'cardio') continue
    const chave = chaveDoDia(diaLocal(new Date(x.sessao_iniciada_em)), periodo)
    const p = porChave.get(chave) ?? { total: somaVazia(), sessoes: new Set<string>(), grupos: new Map() }
    const g = p.grupos.get(ex.grupo) ?? { ...somaVazia(), ordem: ex.ordem }
    x.reps.forEach((r, i) => {
      if (r === null) return
      const carga = cargaDaSerie(x.cargas_kg[i] ?? null, ex.tipo)
      for (const s of [p.total, g]) {
        s.reps += r
        s.carga += carga
        s.series += 1
      }
    })
    p.sessoes.add(x.sessao_id)
    p.grupos.set(ex.grupo, g)
    porChave.set(chave, p)
  }
  if (porChave.size === 0) return []

  const atual = chaveDoDia(diaLocal(hoje), periodo)
  const chaves = [...porChave.keys()].sort()
  const totais: Total[] = []
  for (let c = chaves[0]; c <= atual || c <= chaves[chaves.length - 1]; c = proxima(c, periodo)) {
    const p = porChave.get(c)
    const t = p?.total ?? somaVazia()
    totais.push({
      chave: c,
      ...rotulos(c, periodo),
      reps: t.reps,
      carga: centavos(t.carga),
      series: t.series,
      treinos: p?.sessoes.size ?? 0,
      grupos: [...(p?.grupos ?? new Map<string, Soma & { ordem: number }>())]
        .sort(([na, a], [nb, b]) => a.ordem - b.ordem || na.localeCompare(nb, 'pt-BR'))
        .map(([grupo, g]) => ({ grupo, reps: g.reps, carga: centavos(g.carga), series: g.series })),
    })
  }
  return totais
}
