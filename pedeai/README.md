# Pedeaí

Sistema de pedidos na mesa para restaurantes e lanchonetes. O cliente escaneia o
QR code da mesa, escolhe no cardápio pelo celular e o pedido cai na hora na tela
da cozinha. Sem app para baixar.

## Telas

| Endereço | Quem usa | O que faz |
|---|---|---|
| `/mesa/:numero` | Cliente | Cardápio, sacola com observações, envio do pedido, acompanhamento do status, chamar garçom e pedir a conta |
| `/cozinha` | Cozinha / bar | Comandas em colunas (Novos, Em preparo, Prontos), tempo de espera, alerta sonoro e chamados das mesas |
| `/painel` | Dono / caixa | Contas abertas por mesa e fechamento |
| `/painel/cardapio` | Dono | Categorias, produtos, preços e "esgotado" |
| `/painel/mesas` | Dono | Cadastro de mesas e impressão dos QR codes |

## Rodar

```bash
cd pedeai
npm install
npm run dev
```

Sem configuração, roda em **modo demonstração**: os dados ficam no navegador e
as abas abertas se sincronizam. Abra `/mesa/1` e `/cozinha` lado a lado e faça
um pedido para ver ele chegar.

## Usar com banco de verdade (Supabase)

1. Crie um projeto em supabase.com.
2. No SQL Editor, rode `supabase/schema.sql`.
3. Em Authentication, crie o usuário da equipe (e-mail e senha). Ele acessa a
   cozinha e o painel.
4. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e
   `VITE_SUPABASE_ANON_KEY` (Project Settings → API).

Segurança: o cliente anônimo só lê o cardápio e cria pedidos pela função
`criar_pedido`, que busca nome e preço no banco. Ele não consegue alterar
valores, ver pedidos de outras mesas nem mexer no cardápio.

## Publicar na Vercel

Crie um projeto na Vercel apontando para este repositório com **Root
Directory = `pedeai`**. O `vercel.json` já cuida das rotas.

## Próximos passos

- Vários restaurantes na mesma instalação (coluna `restaurante_id` e regras por restaurante) para vender como assinatura.
- Limite de pedidos por minuto por mesa contra abuso.
- Pagamento por Pix na mesa.
- Impressão automática da comanda em impressora térmica.
- Relatórios de vendas (mais vendidos, ticket médio, horário de pico).
