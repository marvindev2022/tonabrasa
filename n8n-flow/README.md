# WhatsApp da loja

São dois números, para não misturar as conversas: a instância `loja` só envia avisos e a `atendimento` mostra o cardápio e recebe pedidos.

## Avisos de pedido

O backend envia o telefone e o texto de cada mudança de status ao n8n, que manda a mensagem pela Evolution API.

```mermaid
flowchart LR
  api[backend] -->|POST /webhook/order-status| n8n --> evolution[Evolution API] --> cliente[WhatsApp do cliente]
```

## Pedidos pelo chat

```mermaid
flowchart LR
  cliente[WhatsApp do cliente] --> evolution[Evolution API] --> n8n -->|POST /whatsapp/incoming| api[backend]
  api -->|resposta| n8n
```

A conversa e as regras ficam no backend. A API precisa estar na porta 3000 da máquina; o link de cartão usa o Stripe já configurado.

## Como subir

```sh
./setup.sh
```

O script gera o `.env`, sobe os serviços e publica o fluxo. Depois, conecte o número da loja em `http://localhost:8085/manager`, instâncias `loja` e `atendimento` (um número em cada), com a `EVOLUTION_API_KEY` do `.env`.

No `.env` do backend:

```
WHATSAPP_WEBHOOK_URL=http://localhost:5010/webhook/order-status
WHATSAPP_WEBHOOK_TOKEN=<o mesmo valor de n8n-flow/.env>
```

Sem as duas variáveis, o backend não envia nada.

## Antes de usar com clientes

- A conexão por QR code não é oficial e o número pode ser bloqueado. Use um número só da loja.
- Os pedidos de desenvolvimento têm telefones fictícios que podem pertencer a alguém. Não conecte um número com o backend de desenvolvimento apontado para cá sem revisar esses telefones.
- Falta o aceite do cliente para receber avisos.
- Falta hospedar o n8n e a Evolution em um servidor ligado o tempo todo.
