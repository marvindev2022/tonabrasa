#!/bin/sh
set -eu
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  (umask 077; for name in EVOLUTION_API_KEY EVOLUTION_DB_PASSWORD WHATSAPP_WEBHOOK_TOKEN; do
    echo "$name=$(openssl rand -hex 24)"
  done > .env)
fi
. ./.env

docker compose up -d
until curl -sf -o /dev/null http://localhost:5010/healthz; do sleep 2; done

in_n8n() { docker compose exec -T n8n sh -c "$1"; }

printf '[{"id":"backendToken0001","name":"Backend token","type":"httpHeaderAuth","data":{"name":"x-webhook-token","value":"%s"}},{"id":"evolutionKey0001","name":"Evolution API key","type":"httpHeaderAuth","data":{"name":"apikey","value":"%s"}}]' \
  "$WHATSAPP_WEBHOOK_TOKEN" "$EVOLUTION_API_KEY" |
  in_n8n 'umask 077; cat > /tmp/credentials.json; n8n import:credentials --input=/tmp/credentials.json; rm /tmp/credentials.json'
for flow in order-status:orderStatusWa001 ordering:orderChatWa00001; do
  in_n8n 'cat > /tmp/workflow.json; n8n import:workflow --input=/tmp/workflow.json' < "${flow%:*}.json"
  in_n8n "n8n publish:workflow --id=${flow#*:}"
done
docker compose restart n8n

until curl -sf -o /dev/null http://localhost:8085/; do sleep 2; done
evolution() {
  curl -s -o /dev/null -X POST "http://localhost:8085/$1" -H "apikey: $EVOLUTION_API_KEY" -H 'Content-Type: application/json' -d "$2"
}

for instance in loja atendimento; do
  evolution instance/create "{\"instanceName\":\"$instance\",\"integration\":\"WHATSAPP-BAILEYS\"}"
done
evolution webhook/set/atendimento "{\"webhook\":{\"enabled\":true,\"url\":\"http://n8n:5678/webhook/whatsapp-incoming\",\"headers\":{\"x-webhook-token\":\"$WHATSAPP_WEBHOOK_TOKEN\"},\"events\":[\"MESSAGES_UPSERT\"]}}"

echo "Connect at http://localhost:8085/manager: loja (status alerts) and atendimento (ordering)"
