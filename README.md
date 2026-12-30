<p align="center">
  <img src="design-assets/brand/mascote.png" alt="Brasinha, mascote da Tô na Brasa" width="240">
</p>

# Tô na Brasa

Pedidos para lojas de comida: site para o cliente, painel de gestão, app do entregador e login próprio. A primeira loja é uma churrascaria de espetos.

## O problema

A loja pequena de comida costuma escolher entre pagar porcentagem por venda em um aplicativo ou anotar pedido em conversa. A proposta é um site próprio, com mensalidade fixa, em que o cardápio, o estoque, o caixa e os pedidos ficam no mesmo lugar.

## Para quem

| Quem | O que precisa |
|---|---|
| Cliente | Ver o cardápio, pedir para retirar ou receber e acompanhar o pedido |
| Loja | Receber pedidos em fila, vender no balcão, controlar estoque e saber se está dando lucro |

## O que faz

**Cliente:** cardápio ao vivo, carrinho, retirada ou entrega, pagamento na hora de receber ou com cartão pela Stripe (opcional), acompanhamento por status com notificação do navegador e aviso por WhatsApp, carrinho salvo no aparelho, código de confirmação na entrega, programa de fidelidade, combos e cortes vendidos por peso.

**WhatsApp (opcional):** pedido montado no chat, com pagamento no recebimento ou link de cartão, por um número separado do que envia os avisos. Montagem em [n8n-flow](n8n-flow/README.md).

**Loja:** quadro de pedidos com arrastar e soltar, venda de balcão, caixa, estoque, cardápio, promoções, custos e preço de venda, relatórios e perfis de administrador e funcionário.

## Arquitetura

```mermaid
flowchart LR
  site[store-web] --> api[backend · GraphQL]
  admin[admin-web] --> api
  site --> login[auth-web]
  admin --> login
  courier[courier-web] --> api
  courier --> login
  login --> auth[auth · REST]
  api --> db[(PostgreSQL)]
  auth --> db
  api <--> n8n[n8n + Evolution API] <--> whats[WhatsApp]
  api --> redis[(Redis · BullMQ)]
  auth --> redis
```

| Pasta | O que é | Porta |
|---|---|---|
| `backend` | API GraphQL da loja (NestJS, Prisma) | 3000 |
| `auth` | Login próprio (NestJS, argon2id, JWT EdDSA) | 3001 |
| `store-web` | Site do cliente (React, Vite) | 5000 |
| `admin-web` | Painel da loja | 5174 |
| `auth-web` | Telas de login | 5175 |
| `courier-web` | App do entregador | 5176 |
| `n8n-flow` | Fluxos do WhatsApp (n8n, Evolution API) | 5010 e 8085 |

O backend separa `domain` (regras sem framework), `app` (casos de uso) e `infra` (GraphQL, banco, filas).

## Decisões

| Problema | Solução |
|---|---|
| Duas pessoas comprando a última unidade | Baixa de estoque condicional dentro da transação |
| Clique repetido em "Fazer pedido" | Chave de idempotência por pedido |
| Login sem serviço externo | Serviço próprio com PKCE; o backend só verifica a assinatura |
| Cancelar pedido não pago e enviar e-mail | Filas no Redis, com novas tentativas |
| "Meu pedido não chegou" | Código de 4 dígitos, com limite de tentativas |
| Pedido novo saindo antes de um antigo com o mesmo item | Regra de fila aplicada no servidor |

## Rodando

Precisa de Node 22 e Docker.

```bash
cp .env.example .env          # defina POSTGRES_PASSWORD
docker compose up -d --wait
```

Depois siga, nesta ordem, [auth](auth/README.md) (chaves, banco e criação da loja e do administrador) e [backend](backend/README.md) (banco e cardápio de exemplo). Em `store-web`, `admin-web`, `auth-web` e `courier-web`: `npm ci && npm run dev`. `admin-web` usa as dependências de `store-web`.

## Testes

```bash
npm test                      # em cada pasta
```

No `backend`, os testes com banco e o ponta a ponta usam um banco separado:

```bash
npm run build && TEST_DATABASE_URL=postgresql://.../store_test npm test
```

O ponta a ponta sobe a API e percorre carrinho, pedido, cozinha e entrega com código.

## Carga

Medido em uma única máquina, com um processo do backend, sem rede e sem login.

| Cenário | p95 |
|---|---|
| Cardápio, 100 simultâneos | 0,4 s |
| Cardápio, 800 simultâneos | 2,4 s |
| Pedidos, 50 simultâneos | 0,8 s |
| Pedidos, 200 simultâneos | 2,5 s |

Teto observado: cerca de 400 cardápios e 30 pedidos por segundo, sem erros.

## Limites atuais

- Pagamento com cartão só aparece com as chaves da Stripe configuradas no backend (`STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET`); usado em modo de teste.
- O andamento do pedido é atualizado por consulta periódica; só a abertura e o fechamento da loja chegam na hora, por subscription.
- Sem testes de navegador no repositório.
- Uma loja por instalação do backend.
- WhatsApp por conexão não oficial (QR code); o n8n e a Evolution ainda rodam em máquina local, e os avisos só saem com ela ligada. O número de pedidos pelo chat ainda não foi conectado.
- Poucos testes nos fronts `store-web` e `auth-web`.

## Operação

`scripts/backup.sh [pasta]` salva os bancos e as fotos em `backups/`.

Restaurar: `docker compose exec -T postgres pg_restore -U postgres --clean --if-exists -d store < backups/<data>/store.dump`

## Product discovery

As decisões de escopo, o modelo de dados e a exploração da marca estão em [product-discovery-docs](product-discovery-docs/README.md).

## Contribuindo

Versionamento e fluxo de trabalho em [CONTRIBUTING.md](CONTRIBUTING.md).
