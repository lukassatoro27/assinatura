-- O Clube das Flores | Instalação para Supabase (PostgreSQL)
-- Execute o arquivo inteiro no SQL Editor do projeto, com a conta de administração.
-- Requer Supabase Auth. Não cria outro projeto nem usa uma chave secreta.
-- O catálogo começa sem preços. Solicitar não ativa, não cobra nem agenda entregas.
-- Reexecução preserva dados e preços. Não substitui migrações de esquemas incompatíveis.
begin;

create schema if not exists clube_interno;
revoke all on schema clube_interno from public, anon, authenticated;
grant usage on schema clube_interno to authenticated;

-- 1. Catálogo. Valores monetários em centavos de real. NULL significa sob consulta.
create table if not exists public.clube_planos (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,60}$'),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  arranjos_mes smallint not null check (arranjos_mes > 0),
  preco_centavos integer check (preco_centavos > 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.clube_produtos (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,60}$'),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  preco_centavos integer check (preco_centavos > 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
insert into public.clube_planos (slug,nome,arranjos_mes) values
  ('lirio','Plano Lírio',1), ('tulipa','Plano Tulipa',2), ('orquidea','Plano Orquídea',4)
on conflict (slug) do nothing;
insert into public.clube_produtos (slug,nome) values
  ('difusor','Difusor de aromas'), ('spray','Spray de ambiente'), ('vela','Vela aromática')
on conflict (slug) do nothing;

-- 2. A conta é vinculada ao UUID do Auth, jamais ao e-mail digitado.
-- Uma conta com histórico comercial requer tratamento administrativo antes da exclusão.
create table if not exists public.clube_clientes (
  id uuid primary key references auth.users(id) on delete restrict,
  nome text not null check (length(btrim(nome)) between 2 and 120),
  email text not null check (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  telefone text not null check (telefone ~ '^[0-9]{10,11}$'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- O pedido guarda o contato indicado na ocasião, mesmo se o cliente mudar os dados.
create table if not exists public.clube_pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clube_clientes(id),
  chave uuid not null,
  nome text not null check (length(btrim(nome)) between 2 and 120),
  email text not null check (length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  telefone text not null check (telefone ~ '^[0-9]{10,11}$'),
  cidade text not null check (length(btrim(cidade)) between 2 and 100),
  cep text not null check (cep ~ '^[0-9]{8}$'),
  presente boolean not null default false,
  destinatario text,
  observacoes text check (length(observacoes) <= 1000),
  status text not null default 'pendente' check (status in ('pendente','confirmado','concluido','cancelado')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (cliente_id,chave),
  check ((presente and destinatario is not null and length(btrim(destinatario)) between 2 and 120)
         or (not presente and destinatario is null))
);
create index if not exists clube_pedidos_cliente_idx on public.clube_pedidos (cliente_id,criado_em desc);
create index if not exists clube_pedidos_fila_idx on public.clube_pedidos (status,criado_em);

-- Produtos avulsos e mensalidade ficam separados para não repetir a cobrança dos avulsos.
create table if not exists public.clube_pedido_itens (
  pedido_id uuid not null references public.clube_pedidos(id),
  produto_slug text not null references public.clube_produtos(slug),
  nome_produto text not null,
  quantidade smallint not null check (quantidade between 1 and 99),
  preco_unitario_centavos integer check (preco_unitario_centavos > 0),
  subtotal_centavos bigint generated always as (preco_unitario_centavos::bigint * quantidade) stored,
  primary key (pedido_id,produto_slug)
);
create index if not exists clube_itens_produto_idx on public.clube_pedido_itens (produto_slug);

create table if not exists public.clube_assinaturas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null unique references public.clube_pedidos(id),
  plano_slug text not null references public.clube_planos(slug),
  nome_plano text not null,
  arranjos_mes smallint not null check (arranjos_mes > 0),
  preco_mensal_centavos integer check (preco_mensal_centavos > 0),
  status text not null default 'pendente' check (status in ('pendente','ativa','pausada','cancelada','encerrada')),
  inicio date,
  fim date,
  proxima_cobranca date,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (pedido_id,id),
  check (status not in ('ativa','pausada') or (inicio is not null and preco_mensal_centavos is not null)),
  check (fim is null or (inicio is not null and fim >= inicio)),
  check (proxima_cobranca is null or (inicio is not null and proxima_cobranca >= inicio))
);
create index if not exists clube_assinaturas_plano_idx on public.clube_assinaturas (plano_slug);
create index if not exists clube_assinaturas_proxima_idx on public.clube_assinaturas (proxima_cobranca) where status = 'ativa';

-- 3. Operação da loja, após confirmar disponibilidade, preço, endereço e frete.
-- A chave composta impede vincular a entrega ou a cobrança à assinatura de outro pedido.
create table if not exists public.clube_entregas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.clube_pedidos(id),
  assinatura_id uuid,
  data_prevista date not null,
  periodo text check (periodo in ('manha','tarde','noite')),
  destinatario text not null check (length(btrim(destinatario)) between 2 and 120),
  cep text not null check (cep ~ '^[0-9]{8}$'),
  logradouro text not null,
  numero text not null,
  complemento text,
  bairro text not null,
  cidade text not null,
  uf text not null check (uf ~ '^[A-Z]{2}$'),
  frete_centavos integer check (frete_centavos >= 0),
  status text not null default 'agendada' check (status in ('agendada','preparando','em_rota','entregue','cancelada')),
  entregue_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  foreign key (pedido_id,assinatura_id) references public.clube_assinaturas(pedido_id,id),
  check ((status = 'entregue') = (entregue_em is not null))
);
create index if not exists clube_entregas_pedido_idx on public.clube_entregas (pedido_id,assinatura_id);
create index if not exists clube_entregas_data_idx on public.clube_entregas (data_prevista,status);

-- Apenas registro de cobranças. Não armazene número de cartão, CVV, token ou senha.
create table if not exists public.clube_cobrancas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.clube_pedidos(id),
  assinatura_id uuid,
  competencia date, -- primeiro dia do mês de referência, somente para mensalidade
  valor_centavos integer not null check (valor_centavos > 0),
  vencimento date not null,
  provedor text,
  referencia_externa text,
  status text not null default 'pendente' check (status in ('pendente','paga','recusada','cancelada','estornada')),
  paga_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (provedor,referencia_externa),
  foreign key (pedido_id,assinatura_id) references public.clube_assinaturas(pedido_id,id),
  check ((provedor is null) = (referencia_externa is null)),
  check ((assinatura_id is null) = (competencia is null)),
  check (extract(day from competencia) = 1),
  check ((status in ('paga','estornada')) = (paga_em is not null))
);
create index if not exists clube_cobrancas_pedido_idx on public.clube_cobrancas (pedido_id,assinatura_id);
create index if not exists clube_cobrancas_vencimento_idx on public.clube_cobrancas (vencimento) where status='pendente';
create unique index if not exists clube_uma_mensalidade_idx on public.clube_cobrancas (assinatura_id,competencia)
 where assinatura_id is not null and status in ('pendente','paga');

-- 4. O concierge pode ser usado antes da primeira compra.
create table if not exists public.clube_lembretes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 120),
  ocasiao text not null check (length(btrim(ocasiao)) between 1 and 120),
  data date not null check (isfinite(data)),
  criado_em timestamptz not null default now(),
  unique (usuario_id,data,nome,ocasiao)
);

-- 5. Acesso restrito a estes objetos. Não altera outras tabelas ou políticas da loja.
create or replace function clube_interno.atualizar_data()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;
revoke all on function clube_interno.atualizar_data() from public, anon, authenticated;

do $instalacao$
declare
  t text;
begin
  foreach t in array array['clube_planos','clube_produtos','clube_clientes','clube_pedidos',
                           'clube_pedido_itens','clube_assinaturas','clube_entregas','clube_cobrancas','clube_lembretes']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to service_role',t);
    execute format('drop policy if exists clube_ler on public.%I',t);
    if t in ('clube_planos','clube_produtos') then
      execute format('grant select on public.%I to anon, authenticated',t);
      execute format('create policy clube_ler on public.%I for select to anon,authenticated using (ativo)',t);
    elsif t in ('clube_pedido_itens','clube_assinaturas','clube_entregas','clube_cobrancas') then
      execute format('create policy clube_ler on public.%I for select to authenticated using
        (exists (select 1 from public.clube_pedidos p where p.id = pedido_id and p.cliente_id = (select auth.uid())))',t);
    end if;
    if t in ('clube_clientes','clube_pedidos','clube_assinaturas','clube_entregas','clube_cobrancas') then
      execute format('drop trigger if exists clube_atualizado_em on public.%I',t);
      execute format('create trigger clube_atualizado_em before update on public.%I
         for each row execute function clube_interno.atualizar_data()',t);
    end if;
  end loop;
end;
$instalacao$;

create policy clube_ler on public.clube_clientes for select to authenticated using (id = (select auth.uid()));
create policy clube_ler on public.clube_pedidos for select to authenticated using (cliente_id = (select auth.uid()));
create policy clube_ler on public.clube_lembretes for select to authenticated using (usuario_id = (select auth.uid()));
drop policy if exists clube_gravar on public.clube_lembretes;
create policy clube_gravar on public.clube_lembretes for insert to authenticated with check (usuario_id = (select auth.uid()));
drop policy if exists clube_apagar on public.clube_lembretes;
create policy clube_apagar on public.clube_lembretes for delete to authenticated using (usuario_id = (select auth.uid()));

-- A conta só usa estas colunas. Informações de pagamento e logística ficam no painel.
grant select (id,nome) on public.clube_clientes to authenticated;
grant select (id,cliente_id,criado_em,status,cidade) on public.clube_pedidos to authenticated;
grant select (pedido_id,plano_slug,status) on public.clube_assinaturas to authenticated;
grant select (pedido_id,produto_slug,quantidade) on public.clube_pedido_itens to authenticated;
grant select,delete on public.clube_lembretes to authenticated;
grant insert (nome,ocasiao,data) on public.clube_lembretes to authenticated;

-- 6. Catálogo e consultas da conta. Com SECURITY INVOKER, aplicam-se as permissões e a RLS.
create or replace function public.clube_catalogo()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'planos',coalesce((select jsonb_agg(jsonb_build_object(
      'slug',slug,'nome',nome,'preco_centavos',preco_centavos,'arranjos_mes',arranjos_mes)
      order by arranjos_mes,slug) from public.clube_planos where ativo),'[]'::jsonb),
    'produtos',coalesce((select jsonb_agg(jsonb_build_object(
      'slug',slug,'nome',nome,'preco_centavos',preco_centavos)
      order by slug) from public.clube_produtos where ativo),'[]'::jsonb)
  );
$$;

create or replace function clube_interno.itens(p_pedido uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug',produto_slug,'quantidade',quantidade)
                            order by produto_slug),'[]'::jsonb)
  from public.clube_pedido_itens where pedido_id = p_pedido;
$$;

create or replace function public.clube_conta()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'nome',coalesce((select c.nome from public.clube_clientes c where c.id = (select auth.uid())), ''),
    'solicitacoes',coalesce((select jsonb_agg(jsonb_build_object(
       'id',p.id,'criado_em',p.criado_em,'status',p.status,'plano',a.plano_slug,
       'status_assinatura',a.status,'itens',clube_interno.itens(p.id),'cidade',p.cidade)
       order by p.criado_em desc,p.id)
       from public.clube_pedidos p
       left join public.clube_assinaturas a on a.pedido_id = p.id
       where p.cliente_id = (select auth.uid())),'[]'::jsonb),
    'lembretes',coalesce((select jsonb_agg(jsonb_build_object(
       'id',l.id,'nome',l.nome,'ocasiao',l.ocasiao,'data',l.data)
       order by l.data,l.nome)
       from public.clube_lembretes l where l.usuario_id = (select auth.uid())),'[]'::jsonb)
  );
$$;

-- 7. Única operação com privilégios elevados. Mantenha clube_interno fora da Data API.
-- Sempre usa a identidade do Auth. Preços, produtos, frequência e status vêm do banco.
create or replace function clube_interno.solicitar(p_dados jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_usuario uuid := auth.uid();
  v_chave uuid;
  v_nome text := btrim(p_dados->>'nome');
  v_email text := lower(btrim(p_dados->>'email'));
  v_telefone text := regexp_replace(p_dados->>'telefone','[^0-9]','','g');
  v_cidade text := btrim(p_dados->>'cidade');
  v_cep text := regexp_replace(p_dados->>'cep','[^0-9]','','g');
  v_plano text := nullif(btrim(p_dados->>'plano'),'');
  v_presente boolean := coalesce(p_dados->'presente' = 'true'::jsonb,false);
  v_destinatario text := case when v_presente then btrim(p_dados->>'destinatario') end;
  v_obs text := nullif(btrim(p_dados->>'observacoes'),'');
  v_itens jsonb := coalesce(p_dados->'itens','[]'::jsonb);
  v_pedido public.clube_pedidos%rowtype;
  v_qtd integer;
begin
  if v_usuario is null then
    raise exception 'Entre na sua conta para continuar.' using errcode='42501';
  end if;
  if jsonb_typeof(p_dados) is distinct from 'object' or octet_length(p_dados::text) > 32768
     or coalesce(p_dados->>'chave','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'Solicitação inválida. Confira a chave da solicitação.' using errcode='22023';
  end if;
  v_chave := (p_dados->>'chave')::uuid;
  if jsonb_typeof(p_dados->'presente') <> 'boolean'
     or exists (select 1 from jsonb_each(p_dados) as e(k,v)
                where k in ('nome','email','telefone','cidade','cep','plano','observacoes','destinatario')
                and jsonb_typeof(v) not in ('string','null')) then
    raise exception 'Confira o formato dos campos enviados.' using errcode='22023';
  end if;
  if v_telefone ~ '^55[0-9]{10,11}$' then
    v_telefone := substr(v_telefone,3);
  end if;
  if coalesce(length(v_nome),0) not between 2 and 120 or coalesce(length(v_cidade),0) not between 2 and 100
     or length(v_email) > 254 or coalesce(v_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or (p_dados->>'telefone') !~ '^[-+0-9(). ]+$' or coalesce(v_telefone,'') !~ '^[0-9]{10,11}$'
     or (p_dados->>'cep') !~ '^[-0-9. ]+$' or coalesce(v_cep,'') !~ '^[0-9]{8}$'
     or (v_presente and coalesce(length(v_destinatario),0) not between 2 and 120)
     or length(v_obs) > 1000 then
    raise exception 'Revise nome, e-mail, telefone com DDD, cidade, CEP e dados do presente.' using errcode='22023';
  end if;
  if jsonb_typeof(v_itens) <> 'array' then
    raise exception 'Envie os itens em uma lista.' using errcode='22023';
  end if;
  if v_plano is null and jsonb_array_length(v_itens) = 0 then
    raise exception 'Escolha um plano ou um produto.' using errcode='22023';
  end if;
  if exists (select 1 from jsonb_array_elements(v_itens) as t(item)
       where jsonb_typeof(item->'quantidade') is distinct from 'number'
          or (item->>'quantidade') !~ '^[1-9][0-9]?$'
          or jsonb_typeof(item->'slug') is distinct from 'string'
          or (item->>'slug') !~ '^[a-z0-9-]{1,60}$')
     or (select count(distinct item->>'slug') from jsonb_array_elements(v_itens) as t(item))
         <> jsonb_array_length(v_itens) then
    raise exception 'Informe cada produto uma vez, com quantidade entre 1 e 99.' using errcode='22023';
  end if;

  -- Ordenar os itens torna a repetição independente da ordem de exibição da sacola.
  select coalesce(jsonb_agg(jsonb_build_object('slug',slug,'quantidade',quantidade) order by slug),'[]'::jsonb)
    into v_itens from jsonb_to_recordset(v_itens) as t(slug text,quantidade integer);

  -- Serializa as solicitações simultâneas desta conta, inclusive o primeiro cadastro.
  insert into public.clube_clientes (id,nome,email,telefone)
  values (v_usuario,v_nome,v_email,v_telefone) on conflict (id) do nothing;
  perform 1 from public.clube_clientes where id = v_usuario for update;
  select * into v_pedido from public.clube_pedidos where cliente_id = v_usuario and chave = v_chave;
  if found then
    if row(v_pedido.nome,v_pedido.email,v_pedido.telefone,v_pedido.cidade,v_pedido.cep,
           v_pedido.presente,v_pedido.destinatario,v_pedido.observacoes)
       is distinct from row(v_nome,v_email,v_telefone,v_cidade,v_cep,v_presente,v_destinatario,v_obs)
       or (select plano_slug from public.clube_assinaturas where pedido_id = v_pedido.id) is distinct from v_plano
       or clube_interno.itens(v_pedido.id) <> v_itens then
      raise exception 'Esta chave já foi usada com outros dados. Inicie uma nova solicitação.' using errcode='22023';
    end if;
    return jsonb_build_object('id',v_pedido.id,'status',v_pedido.status);
  end if;

  update public.clube_clientes set nome=v_nome,email=v_email,telefone=v_telefone
  where id=v_usuario and row(nome,email,telefone) is distinct from row(v_nome,v_email,v_telefone);
  insert into public.clube_pedidos
    (cliente_id,chave,nome,email,telefone,cidade,cep,presente,destinatario,observacoes)
  values (v_usuario,v_chave,v_nome,v_email,v_telefone,v_cidade,v_cep,v_presente,v_destinatario,v_obs)
  returning * into v_pedido;

  if v_plano is not null then
    insert into public.clube_assinaturas (pedido_id,plano_slug,nome_plano,arranjos_mes,preco_mensal_centavos)
      select v_pedido.id,slug,nome,arranjos_mes,preco_centavos
      from public.clube_planos where slug = v_plano and ativo;
    if not found then
      raise exception 'Plano indisponível. Atualize o catálogo.' using errcode='22023';
    end if;
  end if;

  insert into public.clube_pedido_itens (pedido_id,produto_slug,nome_produto,quantidade,preco_unitario_centavos)
    select v_pedido.id,p.slug,p.nome,i.quantidade,p.preco_centavos
    from jsonb_to_recordset(v_itens) as i(slug text,quantidade integer)
    join public.clube_produtos p on p.slug = i.slug and p.ativo;
  get diagnostics v_qtd = row_count;
  if v_qtd <> jsonb_array_length(v_itens) then
    raise exception 'Produto indisponível. Atualize o catálogo.' using errcode='22023';
  end if;
  return jsonb_build_object('id',v_pedido.id,'status',v_pedido.status);
end;
$$;

create or replace function public.clube_solicitar(p_dados jsonb)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select clube_interno.solicitar(p_dados);
$$;

create or replace function public.clube_lembrete(p_nome text,p_ocasiao text,p_data date)
returns jsonb language plpgsql volatile security invoker set search_path = '' as $$
declare
  v_lembrete public.clube_lembretes%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para continuar.' using errcode='42501';
  end if;
  if coalesce(length(btrim(p_nome)),0) not between 1 and 120
     or coalesce(length(btrim(p_ocasiao)),0) not between 1 and 120
     or p_data is null or not isfinite(p_data) then
    raise exception 'Informe nome, ocasião e uma data válida.' using errcode='22023';
  end if;
  insert into public.clube_lembretes (nome,ocasiao,data)
    values (btrim(p_nome),btrim(p_ocasiao),p_data)
    on conflict do nothing returning * into v_lembrete;
  if not found then
    select * into strict v_lembrete from public.clube_lembretes
      where usuario_id = auth.uid() and nome = btrim(p_nome) and ocasiao = btrim(p_ocasiao) and data = p_data;
  end if;
  return jsonb_build_object('id',v_lembrete.id,'nome',v_lembrete.nome,'ocasiao',v_lembrete.ocasiao,'data',v_lembrete.data);
end;
$$;

create or replace function public.clube_excluir_lembrete(p_id uuid)
returns jsonb language plpgsql volatile security invoker set search_path = '' as $$
begin
  delete from public.clube_lembretes where id = p_id and usuario_id = auth.uid();
  if not found then
    raise exception 'Lembrete não encontrado.' using errcode='P0002';
  end if;
  return jsonb_build_object('id',p_id);
end;
$$;

-- Restringir a execução explicitamente, mesmo em projetos com permissões padrão amplas.
revoke all on function public.clube_catalogo(),public.clube_conta(),public.clube_solicitar(jsonb),
  public.clube_lembrete(text,text,date),public.clube_excluir_lembrete(uuid),
  clube_interno.itens(uuid),clube_interno.solicitar(jsonb)
  from public,anon,authenticated;
grant execute on function public.clube_catalogo() to anon,authenticated;
grant execute on function public.clube_conta(),public.clube_solicitar(jsonb),
  public.clube_lembrete(text,text,date),public.clube_excluir_lembrete(uuid),
  clube_interno.itens(uuid),clube_interno.solicitar(jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
