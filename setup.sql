create table public.conteudo(id uuid primary key default gen_random_uuid(), tipo text not null check(tipo in ('paginas','dojos','alunos','eventos','honras','solicitacoes')), dados jsonb not null default '{}');
alter table public.conteudo enable row level security;
create policy "public read" on public.conteudo for select to anon,authenticated using (tipo in ('paginas','dojos','eventos','honras') or (tipo='alunos' and dados->>'publico'='sim' and dados->>'situacao'='ativo'));
create policy "admin manage" on public.conteudo for all to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin') with check ((auth.jwt()->'app_metadata'->>'role')='admin');
create policy "submit" on public.conteudo for insert to anon,authenticated with check (tipo='solicitacoes' and dados->>'situacao'='pendente');
-- After creating the administrator in Authentication, replace the email below and execute:
-- update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb where email='ADMIN_EMAIL';
insert into public.conteudo(tipo,dados) values ('paginas','{"chave":"inicio","titulo":"Tradição. Disciplina. União.","texto":"Bem-vindo à FNKSI."}'),('dojos','{"nome":"Dojo Exemplo (fictício)","cidade":"Barcarena – PA","mestre":"Sensei Exemplo","graduacao":"5º Dan"}');