# Pedeaí

Sistema de pedidos na mesa para restaurantes e lanchonetes. O cliente escaneia o
QR code da mesa, escolhe no cardápio pelo celular e o pedido cai na hora na tela
da cozinha. Sem app para baixar.

## Vários restaurantes

Cada restaurante tem um endereço próprio, equipe própria e dados isolados:

| Endereço | Quem usa | O que faz |
|---|---|---|
| `/` | Visitante | Apresentação, cadastro e demonstração |
| `/entrar` | Dono / equipe | Login e criação de conta |
| `/restaurantes` | Dono / equipe | Meus restaurantes e cadastro de um novo |
| `/r/<slug>/mesa/<n>` | Cliente | Cardápio, pedido, status, chamar garçom e pedir a conta |
| `/r/<slug>/cozinha` | Cozinha / bar | Comandas em colunas, tempo de espera, alerta sonoro e chamados |
| `/r/<slug>/painel` | Dono / caixa | Contas abertas por mesa e fechamento |
| `/r/<slug>/painel/cardapio` | Dono | Categorias, produtos, preços e "esgotado" |
| `/r/<slug>/painel/mesas` | Dono | Mesas e impressão dos QR codes |

O restaurante `/r/demo` roda sempre no navegador do visitante, mesmo com o
banco ligado, para qualquer pessoa testar sem criar conta.

O isolamento é garantido no banco (regras de linha do Postgres): a equipe só
enxerga o restaurante do qual é membro, e o cliente anônimo só cria pedidos
pela função `criar_pedido`, que busca nome e preço no banco e limita a 10
pedidos por mesa a cada 5 minutos.

## Rodar

```bash
cd pedeai
npm install
npm run dev
```

Sem configuração, roda em **modo demonstração**: os dados ficam no navegador e
as abas abertas se sincronizam. Abra `/r/demo/mesa/1` e `/r/demo/cozinha` lado a lado e faça
um pedido para ver ele chegar.

## Usar com banco de verdade (Supabase)

1. Crie um projeto em supabase.com.
2. No SQL Editor, rode `supabase/schema.sql`.
3. Em Authentication → URL Configuration, coloque o endereço do site publicado
   em Site URL (o link de confirmação de e-mail volta para ele).
4. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (Project Settings → API).

## Publicar na Vercel

Projeto na Vercel apontando para este repositório com **Root Directory =
`pedeai`**. O `vercel.json` já cuida das rotas. As chaves do Supabase entram
em Settings → Environment Variables.

Publicado em https://pedeai-five.vercel.app (projeto `pedeai` na Vercel).

## Próximos passos

- Convidar funcionários pelo painel (a tabela `membros` já suporta).
- Cobrança da assinatura (o campo `plano` já existe; `cancelado` bloqueia pedidos).
- Pagamento por Pix na mesa.
- Impressão automática da comanda em impressora térmica.
- Relatórios de vendas (mais vendidos, ticket médio, horário de pico).
