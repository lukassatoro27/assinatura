# O Clube das Flores

Esta é a versão para hospedar com Supabase. A página inicial já está compilada, com os dois logotipos enviados e os planos Lírio, Tulipa e Orquídea. Os clientes escolhem um plano, produtos avulsos ou ambos, informam se é presente e enviam um pedido de orçamento. A equipe confirma preço, frete e entrega antes de ativar qualquer assinatura.

## Colocar em funcionamento

1. Descompacte o arquivo. Abra a pasta **banco** e siga **GUIA-SUPABASE.md**. Execute **clube-das-flores.sql** no SQL Editor do projeto desejado. O arquivo cria as tabelas e as funções dentro desse banco. O projeto Supabase deve existir previamente.
2. Habilite a autenticação por e-mail e senha. Preencha a URL do seu site nas configurações de autenticação, inclusive para confirmar os cadastros por e-mail.
3. Edite **site/config.js**. Preencha apenas `supabaseUrl` e `supabasePublishableKey` com a URL e a chave pública do projeto. Use a chave publicável ou a chave legada `anon`. Nunca publique senhas, chaves secretas ou a `service_role`.
4. Envie somente o conteúdo da pasta **site** para a pasta pública da hospedagem, mantendo **index.html** e **config.js** juntos. Use HTTPS. Para testar no computador, dentro de **site** execute `python -m http.server 8000 --bind 127.0.0.1` e acesse `http://127.0.0.1:8000`.
5. Em **Minha Conta**, faça um cadastro de teste. Confirme o e-mail se solicitado e entre. Abra **Assine agora**, escolha um plano, adicione os produtos desejados e envie a solicitação. Consulte o número do pedido em **Minha Conta** e confira os registros pelo painel do Supabase.

## Ajustes comerciais

| Plano | Arranjos por mês | Identificador |
| --- | ---: | --- |
| Lírio | 1 | lirio |
| Tulipa | 2 | tulipa |
| Orquídea | 4 | orquidea |

- Os preços começam **sob consulta**. Cadastre o valor mensal na tabela `clube_planos` e o preço unitário em `clube_produtos`, sempre em centavos. Para desativar uma oferta, desmarque `ativo`. Os identificadores das três assinaturas e dos três produtos correspondem às imagens e aos textos do site.
- A loja inclui difusor de aromas, spray de ambiente e vela aromática como sugestões baseadas na referência. Valide a disponibilidade antes de abrir as vendas. Os produtos avulsos entram uma única vez.
- Os pedidos chegam como **pendente**. A equipe consulta a fila pelo SQL do guia, confirma a região, o frete, o endereço completo e o preço, e ativa a assinatura no painel. A cobrança recorrente, os pagamentos, a roteirização e os disparos de mensagens não estão conectados a serviços externos.
- O Concierge salva datas na conta. O botão **Adicionar ao calendário** exporta um arquivo ICS com aviso sete dias antes, sujeito às configurações do calendário do cliente. Favoritos e sacola ficam no navegador.
- A versão privada de demonstração usa um banco separado. Os registros dela não são transferidos ao Supabase. Este pacote usa autenticação por e-mail e senha e só registra solicitações depois que a conexão estiver configurada.

## Alterar a apresentação

A pasta **codigo** contém os componentes React e TypeScript. A página fica em `src/page.tsx`, a conta e os formulários em `src/conta.tsx`, os textos em `src/catalogo.ts`, a conexão em `src/api.ts` e os estilos em `src/globals.css`. As fotografias e fontes locais ficam em **site/assets**. O arquivo **colecao.webp** é usado para exibir as ilustrações e as fotos de apoio da referência, por isso deve permanecer junto aos demais arquivos.

Para recompilar após alterar o código, use Node.js 22 ou mais recente e execute, dentro de **codigo**,

```sh
npm ci
npm run build
```

A compilação atualiza **site/clube.js** e **site/clube.css** e preserva **site/config.js**. Alterar preços no banco ou configurar a conexão dispensa recompilação.

## Repetir a validação do SQL

Na pasta **testes**, execute `npm ci` e `node teste.mjs`. O teste cria um PostgreSQL temporário em memória com PGlite e simula duas contas. Ele verifica a instalação, a reexecução, o histórico, a privacidade entre contas, o registro de pedidos, as entregas e as cobranças. Nenhum teste acessa o seu banco. Mantenha **testes**, **codigo** e **banco** fora da pasta pública.
