-- Orça Fácil | modelo para nuvem (Supabase). NÃO está ligado ao app ainda.
-- Cada usuário (autônomo) só enxerga os próprios dados (RLS).
create table perfis (
  user_id uuid primary key references auth.users on delete cascade,
  nome text, fone text, cidade text, doc text,
  validade int default 7, pgto text, obs text, proximo int default 1
);
create table clientes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  nome text not null, fone text, endereco text
);
create table catalogo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  nome text not null, unidade text, preco numeric(12,2) not null check (preco > 0)
);
create table orcamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  numero int not null, cliente_id uuid references clientes on delete set null,
  cliente_nome text not null, fone text, endereco text, titulo text,
  itens jsonb not null default '[]',            -- [{d,q,u,p}]
  desconto_tipo text default 'v' check (desconto_tipo in ('v','p')), desconto_valor numeric(12,2) default 0,
  validade_dias int default 7, data date not null default current_date,
  pagamento text, observacoes text,
  status text not null default 'rascunho' check (status in ('rascunho','enviado','aprovado','recusado')),
  pago boolean default false, enviado_em date, aprovado_em date,
  unique (user_id, numero)
);
alter table perfis enable row level security;
alter table clientes enable row level security;
alter table catalogo enable row level security;
alter table orcamentos enable row level security;
create policy "meus perfis" on perfis for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meus clientes" on clientes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meu catalogo" on catalogo for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "meus orcamentos" on orcamentos for all using (user_id = auth.uid()) with check (user_id = auth.uid());
