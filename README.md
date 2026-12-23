# O Clube das Flores · Vue 3

Projeto em Vue 3, TypeScript e Vite. A pasta `dist` contém o site compilado, com os dois logotipos, as fontes e as imagens locais. Para conferir o catálogo sem instalar nada, descompacte o ZIP e abra `dist/index.html`. Para testar cadastro, pedidos e lembretes, use o site servido em localhost ou HTTPS com o Supabase configurado.

## Editar e rodar no computador

Com Node.js 22.12 ou superior e npm, abra o terminal na pasta que contém este arquivo e execute os comandos abaixo.

```sh
npm ci
npm run dev
```

Abra o endereço local exibido no terminal. Depois das alterações, execute `npm run build` para verificar o TypeScript e gerar a pasta `dist`. O comando `npm run preview` serve a última compilação para conferência.

## Ligar ao Supabase e publicar

1. Use o projeto Supabase onde o clube já está instalado ou crie um projeto novo. Se já instalou o SQL do pacote anterior, as tabelas continuam compatíveis. Em uma instalação nova, execute `banco/clube-das-flores.sql` no SQL Editor do projeto. Confira o catálogo com `select public.clube_catalogo();`.
2. Habilite o acesso por e-mail e senha e configure o endereço do site para confirmação de e-mail. Consulte `banco/GUIA-SUPABASE.md` para conferir as permissões e operar os pedidos.
3. Em `public/config.js`, preencha `supabaseUrl` com a URL do projeto e `supabasePublishableKey` com a chave pública publicável ou a antiga `anon`. Nunca coloque a senha do banco, uma chave secreta ou a chave `service_role` nesse arquivo.
4. Execute `npm run build`. Se quiser usar a compilação já incluída, edite diretamente `dist/config.js`. Uma nova compilação substitui esse arquivo pela cópia de `public/config.js`.
5. Envie somente o conteúdo de `dist` para a pasta pública da hospedagem HTTPS. Mantenha `index.html`, `config.js` e a pasta `assets` juntos. Guarde os arquivos do banco, os testes e o código-fonte fora da pasta pública.
6. Crie uma conta de teste em **Minha Conta**, confirme o e-mail se solicitado e entre. Escolha um plano em **Assine agora**, adicione um produto e envie o pedido de orçamento. Confira o protocolo no histórico e a solicitação em `clube_pedidos`. Teste também o cadastro e a exclusão de um lembrete.

## Catálogo e operação

| Plano | Arranjos por mês | Identificador |
| --- | ---: | --- |
| Lírio | 1 | lirio |
| Tulipa | 2 | tulipa |
| Orquídea | 4 | orquidea |

- Os preços começam sob consulta. Preencha `preco_centavos` em `clube_planos` e `clube_produtos` para exibir os valores em reais. Para retirar uma oferta, desmarque `ativo`. A loja inclui difusor, spray e vela, vendidos como itens avulsos. Confira a disponibilidade antes do lançamento.
- Cada pedido fica pendente até a equipe confirmar valor, endereço, frete e disponibilidade. A ativação é manual. As tabelas permitem registrar cobranças e entregas. Cobrança recorrente automática e envio de mensagens por e-mail ou WhatsApp exigem integração adicional.
- O Concierge salva as datas na conta e permite baixar um arquivo de calendário com lembrete. Sacola e favoritos ficam no navegador e reutilizam as chaves da versão anterior quando o domínio, protocolo e porta permanecem iguais.
- A prévia privada hospedada tem banco e acesso próprios. O pacote baixado usa o Supabase configurado por você. Os registros dessas instalações ficam separados.

## Onde editar

| Arquivo | Conteúdo |
| --- | --- |
| `src/App.vue` | Navegação entre seções, busca e janelas |
| `src/components/Inicio.vue` e `Cabecalho.vue` | Página inicial, menu e rodapé |
| `src/components/AreaCliente.vue` | Acesso, formulário de orçamento, histórico e Concierge |
| `src/components/Sacola.vue` e `src/useClube.ts` | Plano escolhido, produtos, quantidades e favoritos |
| `src/catalogo.ts` | Textos, planos, produtos e Diário Floral |
| `src/api.ts` | Autenticação e chamadas às funções do Supabase |
| `src/globals.css` e `public/assets` | Estilos, imagens, fontes e licenças |

## Testes locais

Na raiz, rode `npm test` para testar a interface com o serviço de dados simulado. Para conferir as regras do banco, rode os comandos abaixo a partir da raiz. O teste usa PostgreSQL temporário em memória com PGlite, simula duas contas e verifica instalação, reexecução, separação dos dados, solicitações, entregas e cobranças. Os testes não acessam o banco de produção.

```sh
cd testes
npm ci
node teste.mjs
```
