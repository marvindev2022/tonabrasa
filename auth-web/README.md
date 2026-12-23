# Tela de login

Login e cadastro em um só domínio. A loja manda o cliente para:

```
/?storeId=...&redirectUri=...&codeChallenge=...&state=...   (&screen=signup para o cadastro)
```

Depois de entrar, o cliente volta para `redirectUri` com `code` e `state`. A loja troca o código em `POST /token` e deve conferir o `state`.

## Rodando

Com o [auth](../auth/README.md) de pé na porta 3001:

```bash
nvm use
npm install
npm run dev
```

Em produção, `/login` e `/register` precisam ser encaminhados ao `auth` no mesmo domínio.

O mascote e os ingredientes ficam em `public/art/`. Nome e frase da loja estão em `src/brand.ts`.
