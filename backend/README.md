# Backend

NestJS, GraphQL, Prisma e PostgreSQL.

```
src/
  config/            variáveis de ambiente validadas na subida
  shared/database/   conexão com o banco
  modules/<contexto>/
    domain/          regras e validação, sem framework
    app/             casos de uso e contratos de repositório
    infra/           GraphQL e Prisma
test/
```

## Rodando

```bash
nvm use
npm install
cp .env.example .env
docker compose -f ../docker-compose.yml up -d --wait
npm run db:migrate
npm run build && npm run seed
npm run start:dev
```

`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`.

## Login

O [auth](../auth/README.md) emite o token; aqui ele é só verificado com `AUTH_PUBLIC_KEY`, e precisa ser da loja em `STORE_ID`. Quem está logado envia `Authorization: Bearer <token>`. O site usa a consulta pública `menu`. `categories`, `products` e alterar o cardápio exigem `store_admin`; `claimCart`, `myAddresses`, `saveAddress`, `deleteAddress`, `deleteMyData`, `placeOrder`, `myOrders` e `cancelOrder` exigem cliente. `storeOrders`, `advanceOrder` e `sell` (venda de balcão) aceitam funcionário ou administrador; `report`, `stockMovements` e `moveStock` exigem `store_admin`, que também pode comprar como cliente.

## Pedidos

Pelo app, nascem como `pending_payment`, com o estoque reservado por 30 minutos; vencido o prazo, são cancelados e o estoque volta. Com pagamento na entrega ou retirada, nascem como `received` e não expiram. Máximo de 3 em aberto e 10 por hora por cliente, e até 50 unidades em aberto (no Pix, só contam itens com estoque ou limite diário). O teste de compras simultâneas usa um banco real: `TEST_DATABASE_URL=... npm test`.

## Proteções

Consultas de até 300 tokens e sem apelidos, limite de requisições por IP e WebSocket só para o aviso da loja. Os contadores ficam em memória e valem para uma instância só.

Em produção são obrigatórias `REDIS_URL`, `TRUST_PROXY_HOPS` e `PUBLIC_URL`.

## Ainda não tem

Pagamento e escolha do banco por loja.
