-- Packs de treino: listas de exercícios salvas com um nome. Escolher um pack começa um treino
-- programado com os exercícios dele, na ordem de pack_exercicios.posicao.
create table public.packs (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome      text not null,
  criado_em timestamptz not null default now(),
  unique (user_id, nome)
);

-- Excluir um exercício do catálogo também o tira dos packs.
create table public.pack_exercicios (
  pack_id      uuid not null references public.packs (id) on delete cascade,
  exercicio_id uuid not null references public.exercicios (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  posicao      smallint not null,
  primary key (pack_id, exercicio_id)
);

create index pack_exercicios_exercicio_id_idx on public.pack_exercicios (exercicio_id);

alter table public.packs           enable row level security;
alter table public.pack_exercicios enable row level security;

create policy dono on public.packs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy dono on public.pack_exercicios for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.packs, public.pack_exercicios to authenticated;
