-- Meta semanal de séries por grupo, para o progresso da semana na página inicial.
-- null = grupo sem meta. A semana vai de segunda a domingo, como no relatório.
alter table public.grupos
  add column meta_series_semana smallint check (meta_series_semana >= 0);

comment on column public.grupos.meta_series_semana is
  'Meta de séries por semana (segunda a domingo); null = sem meta. Editável na tela Metas semanais.';

-- Metas iniciais (tabela de 15/12/2026): 99 séries por semana no total.
update public.grupos g
set meta_series_semana = m.meta
from (values
  ('Peito', 15), ('Costas', 18), ('Ombros', 12), ('Bíceps', 6), ('Tríceps', 9),
  ('Quadríceps', 12), ('Posterior', 9), ('Glúteos', 6), ('Adutores', 3), ('Abdutores', 3),
  ('Abdômen', 6)
) as m(nome, meta)
where g.nome = m.nome;
