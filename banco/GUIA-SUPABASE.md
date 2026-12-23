# O Clube das Flores · Banco de dados

## Instalar a versão portátil

1. Abra o projeto desejado no Supabase. Para testar, prefira um projeto separado. Se já houver tabelas com o prefixo `clube_`, confira os nomes e a estrutura antes de executar.
2. Em **SQL Editor**, abra uma nova consulta, cole o conteúdo completo de `clube-das-flores.sql` e execute. Essa operação cria nove tabelas no banco do projeto, cinco funções públicas e as permissões de acesso.
3. Em outra consulta, execute `select public.clube_catalogo();`. Confira os planos Lírio, Tulipa e Orquídea, com 1, 2 e 4 arranjos mensais, além do difusor, do spray e da vela.
4. Mantenha a Data API habilitada com o esquema `public`. Deixe `clube_interno` fora dos esquemas expostos. Em **Authentication**, habilite o cadastro por e-mail e senha. Configure a URL do site para a confirmação de e-mail.
5. Em `public/config.js` (código-fonte) ou `dist/config.js` (versão já compilada), preencha `supabaseUrl` com a URL do projeto e `supabasePublishableKey` com a chave pública do mesmo projeto. Nunca coloque a senha do banco, uma chave secreta ou `service_role` no navegador.
6. Abra o site servido por HTTP local ou HTTPS. Crie uma conta de teste, confirme o e-mail se solicitado, entre e envie uma solicitação. Confira o histórico e cadastre uma data no Concierge. Entre com outra conta e confirme que os registros ficam separados.

## Operar o clube

- **Catálogo.** Em **Table Editor**, edite `preco_centavos` em `clube_planos` e `clube_produtos`. Multiplique cada valor em reais por 100. Deixe o campo nulo para preços sob consulta. Para retirar uma oferta, desmarque `ativo`. Preserve os identificadores `slug` usados pelo site.
- **Solicitações.** Consulte `clube_pedidos` e `clube_clientes`. Cada envio registra o contato, a cidade e o CEP. Uma solicitação pode conter uma assinatura em `clube_assinaturas`, produtos avulsos em `clube_pedido_itens` ou ambos. Os preços são copiados do catálogo no envio. Mudanças futuras no catálogo preservam o histórico.
- **Confirmação.** Valide a região atendida, o preço, o frete, o endereço completo e o aceite do cliente. Atualize o pedido para `confirmado`. Na assinatura, registre `preco_mensal_centavos`, `inicio` e `status = ativa` na mesma edição. O pedido e a assinatura têm estados independentes.
- **Entregas e cobranças.** Registre a programação em `clube_entregas` e cada pagamento em `clube_cobrancas`, vinculando `pedido_id`. Para mensalidades, preencha também `assinatura_id` e `competencia` com o primeiro dia do mês de referência. A mesma assinatura admite uma única cobrança paga ou pendente por competência.
- **Concierge.** Cada cliente pode registrar e remover as próprias datas em `clube_lembretes`.

O cadastro registra solicitações pendentes. A ativação depende da equipe. Processar pagamentos, renovar cobranças, agendar entregas automaticamente ou enviar avisos por WhatsApp e e-mail exige integrações adicionais.

## Consultar a fila pelo SQL Editor

A consulta exibe dados de contato. Use-a apenas na área administrativa.

```sql
select p.id, p.criado_em, p.nome, p.telefone, p.email, p.cidade, p.cep,
       p.presente, p.destinatario, p.observacoes, a.nome_plano,
       (select string_agg(i.quantidade || ' × ' || i.nome_produto, ', ' order by i.nome_produto)
          from public.clube_pedido_itens i where i.pedido_id = p.id) as produtos
  from public.clube_pedidos p
  left join public.clube_assinaturas a on a.pedido_id = p.id
 where p.status = 'pendente'
 order by p.criado_em;
```

## Integração

| Função | Acesso | Finalidade |
| --- | --- | --- |
| `clube_catalogo()` | Público | Planos e produtos ativos |
| `clube_solicitar(p_dados)` | Cliente autenticado | Registra pedido, itens e plano em uma transação |
| `clube_conta()` | Cliente autenticado | Nome, solicitações e lembretes da própria conta |
| `clube_lembrete(p_nome, p_ocasiao, p_data)` | Cliente autenticado | Salva uma data especial |
| `clube_excluir_lembrete(p_id)` | Cliente autenticado | Exclui um lembrete próprio |

Cada envio usa uma chave UUID. Se a conexão cair, repita o envio com os mesmos dados e a mesma chave para recuperar o pedido. Para uma nova solicitação, gere outra chave. A identidade vem da sessão do Supabase Auth. O e-mail digitado serve para contato.

Reexecutar o mesmo arquivo preserva os dados e os preços. As permissões e funções do clube são reaplicadas. O banco impede a exclusão direta de contas do Auth que tenham histórico comercial. Trate esses registros administrativamente antes de excluir a conta.
