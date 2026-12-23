# Auth

Login próprio das lojas: e-mail e senha, conta separada por loja.

| Rota | Corpo | Resposta |
|---|---|---|
| `POST /register` | `storeId, email, name, phone, password, redirectUri, codeChallenge` | `code` |
| `POST /login` | `storeId, email, password, redirectUri, codeChallenge` | `code` |
| `GET /password-key` | | `publicKey` (RSA-OAEP, SHA-256) |
| `POST /token` | `grantType: authorization_code, code, codeVerifier, redirectUri` ou `grantType: refresh_token` (o refresh token vem do cookie) | `accessToken, expiresIn` e o cookie |
| `POST /logout` | `{}` (o refresh token vem do cookie) | 204 |
| `POST /password/forgot` | `storeId, email` | 204; envia o link por e-mail |
| `POST /password/reset` | `token, password` | 204 |

## Funcionários

`GET`, `POST` e `DELETE /staff`, só para o administrador da loja.

## Conta do cliente

Exigem `Authorization: Bearer <token>` de cliente ou de administrador da loja.

| Rota | Corpo | Resposta |
|---|---|---|
| `GET /account` | | `name, email, phone` |
| `PATCH /account` | `name, phone` | `name, email, phone` |
| `POST /account/password` | `currentPassword, newPassword` | novos tokens; as outras sessões caem |
| `POST /account/sign-out-everywhere` | | 204 |
| `POST /account/delete` | `password` | 204 |

Um token de acesso já emitido vale até expirar (15 min).

Os campos `password`, `currentPassword` e `newPassword` vão cifrados com a chave de `/password-key`; texto puro é recusado. Isso reduz a exposição em logs e intermediários e não substitui o HTTPS. A chave vive na memória, o que vale para uma instância só.

O refresh token vai em um cookie `HttpOnly`, `SameSite=Strict`, um por site de origem. Por isso os fronts e o `auth` precisam estar no mesmo domínio registrável (por exemplo, `loja.exemplo.com` e `auth.exemplo.com`).

## Lojas

Com o cabeçalho `x-admin-key` igual a `ADMIN_API_KEY`:

| Rota | Corpo |
|---|---|
| `POST /stores` | `id?, name, redirectUris, origins` |
| `GET /stores` | |
| `PATCH /stores/:id` | `name?, redirectUris?, origins?` |

`redirectUris` é para onde o login pode devolver o código; `origins`, quais sites o navegador pode chamar. Só `https`, ou `http` em `localhost`. As mudanças valem na hora.

## Administrador da loja

```bash
npm run build
npm run create-admin -- <storeId> <email> "<nome>"
```

A senha é gerada e mostrada uma única vez. O login usa a mesma rota dos clientes.

`codeChallenge` é o SHA-256 em base64url do `codeVerifier` (PKCE).

## Rodando

```bash
nvm use
npm install
cp .env.example .env
docker compose -f ../docker-compose.yml up -d --wait
npm run db:migrate
npm run start:dev
```

`ADMIN_API_KEY` tem no mínimo 32 caracteres (`openssl rand -hex 32`). `JWT_PRIVATE_KEY` é uma chave Ed25519 em PEM, codificada em base64; a pública vai no `AUTH_PUBLIC_KEY` do back:

```bash
node -e "const k=require('crypto').generateKeyPairSync('ed25519');for(const[n,o,t]of[['JWT_PRIVATE_KEY',k.privateKey,'pkcs8'],['AUTH_PUBLIC_KEY',k.publicKey,'spki']])console.log(n+'='+Buffer.from(o.export({type:t,format:'pem'})).toString('base64'))"
```

## Ainda não tem

Verificação e troca de e-mail, segundo fator, Google e administrador da plataforma.

## Limites

Senha errada: 10 por conta e IP e 100 por conta a cada 15 minutos. Os contadores ficam em memória e valem para uma instância só.

Em produção são obrigatórias `REDIS_URL`, `TRUST_PROXY_HOPS` e `LOGIN_URL`.
