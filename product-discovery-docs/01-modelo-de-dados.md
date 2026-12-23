# Modelo de dados

Status: RASCUNHO para aprovação (2026-12-22). Base: [escopo](00-escopo.md).

PostgreSQL. Dinheiro em centavos (inteiro), datas em `timestamptz`, ids `uuid`.
Três tipos de banco: `platform` (um), `auth` (um) e `store` (um por loja). Não há chave estrangeira entre bancos.

## platform
```
store               id, name, slug*, domain*, database_name*, status(active|blocked), theme jsonb, created_at
payment_credential  store_id > store, provider, public_key, secret_encrypted          pk(store_id, provider)
```

## auth
```
user            id, store_id?, role(customer|store_admin|platform_admin), email, name, phone,
                password_hash?, google_subject?, email_verified_at?, blocked_at?, created_at
                unique(store_id, email) nulls not distinct
                unique(store_id, google_subject)
session         id, user_id > user, family_id, refresh_token_hash*, expires_at, revoked_at?
auth_code       code_hash*, user_id > user, redirect_uri, code_challenge, expires_at, used_at?
store_client    id, name, redirect_uris[], origins[]
one_time_token  token_hash*, user_id > user, purpose(verify_email|reset_password), expires_at, used_at?
```
- `store_id` é nulo só para `platform_admin`.
- Já criados: `user` (sem `google_subject` e `email_verified_at`; `store_id` obrigatório), `session` e `auth_code`.
- O login segue o fluxo de código com PKCE: a tela de login recebe um código de uso único (60 s) e o site da loja o troca pelos tokens.
- O token de acesso leva `sub`, `store` e `role`; a API escolhe o banco pelo `store` e rejeita divergência com o site de origem.
- Reuso de refresh token revogado derruba a `family_id` inteira.

## store

### Cardápio
```
category              id, name, position, active
product               id, category_id > category, name, description, highlight, photo_url, price_cents,
                      position, active, paused, stock_qty?, weekdays, available_from?, available_to?
option_group          id, name, min_choices, max_choices, price_rule(sum|highest|average)
option                id, group_id > option_group, name, price_cents, position, active, stock_qty?
product_option_group  product_id > product, group_id > option_group, position        pk(product_id, group_id)
```
- `check (stock_qty >= 0)` e `check (0 <= min_choices and min_choices <= max_choices)`.
- `stock_qty` nulo significa ilimitado.
- Preço unitário = `product.price_cents` + resultado de cada grupo. Na pizza, o produto pode custar 0 e cada sabor levar o preço cheio, com `highest`.
- `average` arredonda para cima no centavo.

### Carrinho
```
cart       id, user_id?, updated_at
cart_item  cart_id > cart, product_id > product, quantity, notes?, created_at   pk(cart_id, product_id)
```
- Fica salvo no servidor. O navegador guarda o `cart.id`; no login, `claimCart` liga o carrinho à conta (`user_id`) e junta com o que ela já tinha, valendo a quantidade do carrinho mais recente.
- Carrinho ligado a uma conta só é visível para ela.
- O carrinho não guarda preço nem reserva estoque: preço e disponibilidade são calculados na leitura.
- Opções de produto vão exigir um `id` próprio em `cart_item`.

### Entrega e funcionamento
```
settings          delivery_mode(neighborhood|distance), latitude, longitude, accepting_orders      (linha única)
opening_hour      weekday, opens_at, closes_at
delivery_zone     neighborhood*, fee_cents
delivery_band     max_km*, fee_cents
address  id, user_id, label, zip_code, street, number, complement, district, city, state, is_default, created_at
```

### Pedido e pagamento
```
order                 id, number*, user_id, customer_name, customer_phone, fulfillment(delivery|pickup),
                      address jsonb?, status, cancel_reason?, subtotal_cents, delivery_fee_cents, total_cents,
                      idempotency_key*, expires_at, created_at
order_item            id, order_id > order, product_id, product_name, unit_price_cents, quantity, notes?
order_item_option     order_item_id > order_item, option_id, group_name, option_name, price_cents
order_status_history  order_id > order, status, changed_by?, changed_at
payment               id, order_id > order, method(pix|card), provider_payment_id*,
                      status(pending|approved|rejected|expired|refund_pending|refunded), amount_cents, created_at
webhook_event         provider_event_id*, received_at
```
`*` único · `?` opcional · `>` chave estrangeira

- O pedido copia nomes, preços e endereço: editar o cardápio não altera pedido antigo.
- `idempotency_key` impede que um clique duplo crie dois pedidos.

## Status do pedido
```
pending_payment → paid → preparing → ready ──────────────┐
                                   → out_for_delivery ───┴→ completed
pending_payment | paid | preparing → cancelled
```
Pagamento confirmado depois do cancelamento por expiração: tenta reservar de novo e volta a `paid`; sem estoque, segue cancelado e é estornado.
O webhook usa uma URL por loja (`/webhooks/mercadopago/:storeId`), que define o banco.
Cancelar um pedido pago leva o `payment` a `refund_pending` e depois `refunded`.

## Estoque
Na criação do pedido, em uma única transação, para cada produto e opção com `stock_qty`:
```sql
UPDATE product SET stock_qty = stock_qty - :n
WHERE id = :id AND (stock_qty IS NULL OR stock_qty >= :n);
```
- Zero linhas afetadas desfaz o pedido inteiro. O mesmo vale para `option`.
- Linhas atualizadas sempre em ordem de id, para evitar deadlock.
- A devolução ocorre só na transição `pending_payment → cancelled`, uma única vez.
- Uma tarefa periódica cancela pedidos com `expires_at` vencido.
