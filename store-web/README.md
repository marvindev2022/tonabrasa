# Site da loja

Cardápio, carrinho e login. Com o [back](../backend/README.md) na porta 3000, o [auth](../auth/README.md) na 3001 e a [tela de login](../auth-web/README.md) na 5175:

```bash
nvm use
npm install
npm run dev
```

Abre em `http://localhost:5000`. Os endereços e o id da loja vêm de `.env.development` (modelo em `.env.example`). Nome, selo e rodapé estão em `src/brand.ts`.
