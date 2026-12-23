# Admin da loja

Visão geral, venda de balcão, pedidos (com aviso sonoro), vendas, produtos vendidos, estoque, prévia do site e cardápio: seções (com ordem), itens, foto, preço, promoção, combo, destaque e quantidade por dia. Porta 5174.

```bash
nvm use
npm install
cp .env.example .env.development
npm run dev
```

Reaproveita sessão, formatação e estilo de `../store-web/src`. Precisa do back (3000), do auth (3001) e da tela de login (5175).

A conta de administrador é criada em `auth/`:

```bash
npm run create-admin -- <storeId> <email> "<nome>"
```
