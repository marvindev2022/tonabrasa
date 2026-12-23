# Escopo

Status: RASCUNHO para aprovação (2026-12-22). Nome do produto: Tô na Brasa.

## Produto
SaaS para lojas de comida (pizza, lanches, petiscos e bebidas, doces). Cada loja tem seu site para vender e usa o admin para gerenciar.

## Primeira loja
Churrasco: espetos e porções. É a referência para o primeiro site.

## Definido
- Um site por loja.
- Um modelo de admin para todas, com login por loja e sem mistura de dados.
- Um banco por loja.
- O cliente precisa estar logado para comprar. A conta é separada por loja.
- Autenticação própria, no estilo Auth0, com login pelo Google.
- Senhas guardadas como hash (argon2id), nunca criptografadas.
- A API é GraphQL, com cache para resposta rápida.
- Um item nunca é vendido além do estoque, mesmo com compras simultâneas.
- Os sites terão certificado (HTTPS), configurado no fim.
- Pagamento no site com Pix ou cartão (Mercado Pago ou PagSeguro).
- Entrega e retirada.
- Taxa de entrega por bairro ou por distância.
- Mensalidade por loja, sem porcentagem por venda.
- A loja monta e edita o cardápio no admin, e o site reflete a mudança.
- Começar só com Mercado Pago.
- Serviço de auth separado da API (pasta `auth/`), com tela de login em um único domínio.
- Contas de cliente guardadas no banco do auth.
- Estoque: reserva ao criar o pedido, com prazo igual ao da cobrança.
- Login por e-mail e senha além do Google, com verificação de e-mail e recuperação de senha.
- Fora da primeira versão: MFA, SSO e outros logins sociais.
- Certificados gratuitos e renovados automaticamente (Let's Encrypt).
- Domínio de cada loja: próprio ou subdomínio da plataforma.
- Aparência da loja (logo, cores, banner) editada pelo dono da plataforma na primeira versão.
- Distância depende de um serviço de geolocalização, que pode ter custo.

## Arquitetura
```
site da loja A ─┐                    ┌─ banco loja A
site da loja B ─┼─► API única ───────┼─ banco loja B
site da loja C ─┘        ▲           └─ banco loja C
                         │
                  admin único (o login define a loja)
                         │
                  bancos platform (lojas, credenciais, ativo/bloqueado) e auth (contas)
```
- React + Vite nos sites e no admin, NestJS na API, PostgreSQL com um banco por loja no mesmo servidor.
- Os sites compartilham a lógica de cardápio, carrinho e pedido; muda a identidade de cada um.
- Mudança de schema é aplicada em todos os bancos por script.

## Primeira versão

### Cliente
- Cadastro, login e recuperação de senha.
- Cardápio com grupos de opções e observações.
- Carrinho, entrega ou retirada, Pix ou cartão.
- Acompanhamento do pedido.

### Admin da loja
- Login.
- Categorias e produtos: criar, editar, reordenar, foto, preço, pausar esgotado.
- Grupos de opções reaproveitáveis e prévia como o cliente vê.
- Modelos prontos: pizza, lanche, porção, doce.
- Pedidos em tempo real e status.
- Taxa de entrega (bairro primeiro, distância depois) e horário de funcionamento.
- Recusar pedido pago com estorno.

### Dono da plataforma
- Cadastrar loja.
- Ativar e bloquear (mensalidade cobrada por fora).

## Cardápio
```
Categoria
└─ Produto (nome, foto, descrição, preço, disponibilidade)
   └─ Grupo de opções (nome, mínimo, máximo, regra de preço: soma | maior | média)
      └─ Opção (nome, preço, ativa)
```
Meio a meio é um grupo "Sabores" de 1 a 2 opções.

## Regras de pagamento e pedido
- Cada loja recebe na própria conta; credenciais criptografadas no banco platform.
- Dados do cartão viram token no navegador e não passam pela API.
- O pedido só chega à cozinha com o pagamento confirmado por webhook idempotente.
- A API calcula o preço. Se ele mudou, o cliente é avisado antes de pagar.

## Estoque
- Controle opcional por produto ou opção; sem quantidade informada, é ilimitado (feito na hora).
- A baixa é atômica e condicional no banco da loja (ver [modelo de dados](01-modelo-de-dados.md)); o pedido inteiro reserva ou nada reserva.
- Cobrança expirada ou recusada devolve a quantidade. Pagamento confirmado depois da devolução tenta reservar de novo; sem estoque, é estornado.
- O cache é só para exibição; a disponibilidade é decidida no banco.
- Teste obrigatório: compras simultâneas da última unidade, só uma passa.

## Fica para depois
Cupom, avaliações, fidelidade, app de motoboy, cobrança automática da mensalidade, simulação de custo e margem.
