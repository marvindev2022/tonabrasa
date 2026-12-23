const rgb = (hex) => ({
  r: parseInt(hex.slice(0, 2), 16) / 255,
  g: parseInt(hex.slice(2, 4), 16) / 255,
  b: parseInt(hex.slice(4, 6), 16) / 255,
});
const paint = (hex) => [{ type: 'SOLID', color: rgb(hex) }];

const text = (parent, chars, size, color = '1A1A1A', style = 'Regular') => {
  const node = figma.createText();
  node.fontName = { family: 'Inter', style };
  node.characters = chars;
  node.fontSize = size;
  node.fills = paint(color);
  parent.appendChild(node);
  return node;
};

const centered = (parent, chars, size, color, style) => {
  const node = text(parent, chars, size, color, style);
  node.layoutSizingHorizontal = 'FILL';
  node.textAutoResize = 'HEIGHT';
  node.textAlignHorizontal = 'CENTER';
};

const stack = (parent, name, direction, spacing) => {
  const node = figma.createFrame();
  node.name = name;
  node.layoutMode = direction;
  node.primaryAxisSizingMode = 'AUTO';
  node.counterAxisSizingMode = 'AUTO';
  node.itemSpacing = spacing;
  node.fills = [];
  parent.appendChild(node);
  return node;
};

const fix = (node, width, height, padding) => {
  node.resize(width, height);
  node.layoutSizingHorizontal = 'FIXED';
  node.layoutSizingVertical = 'FIXED';
  node.primaryAxisAlignItems = 'CENTER';
  node.counterAxisAlignItems = 'CENTER';
  node.paddingLeft = node.paddingRight = padding;
};

const board = (name, y, width, height, title, subtitle) => {
  const frame = figma.createFrame();
  frame.name = name;
  frame.y = y;
  frame.resize(width, height);
  frame.fills = paint('FFFFFF');
  Object.assign(text(frame, title, 32, '1A1A1A', 'Bold'), { x: 32, y: 24 });
  Object.assign(text(frame, subtitle, 14, '666666'), { x: 32, y: 68 });
  return frame;
};

const boxColors = { person: '08427B', system: '1168BD', container: '438DD5', data: '2E6295', external: '8A8A8A' };

const box = (parent, kind, x, y, title, tag, body, width = 300, height = 130) => {
  const node = stack(parent, title, 'VERTICAL', 4);
  node.fills = paint(boxColors[kind]);
  node.cornerRadius = kind === 'person' ? 40 : 10;
  fix(node, width, height, 16);
  node.x = x;
  node.y = y;
  centered(node, title, 17, 'FFFFFF', 'Bold');
  centered(node, tag, 11, 'FFFFFF', 'Regular');
  centered(node, body, 12, 'FFFFFF', 'Regular');
  return node;
};

const centerOf = (node) => ({ x: node.x + node.width / 2, y: node.y + node.height / 2 });

const edge = (node, target) => {
  const center = centerOf(node);
  const dx = target.x - center.x;
  const dy = target.y - center.y;
  const scale = Math.min(
    dx ? node.width / 2 / Math.abs(dx) : Infinity,
    dy ? node.height / 2 / Math.abs(dy) : Infinity,
  );
  return { x: center.x + dx * scale, y: center.y + dy * scale };
};

const link = async (parent, from, to, label, both = false) => {
  const start = edge(from, centerOf(to));
  const end = edge(to, centerOf(from));
  const origin = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y) };
  const line = figma.createVector();
  parent.appendChild(line);
  line.name = `${from.name} → ${to.name}`;
  await line.setVectorNetworkAsync({
    vertices: [
      { x: start.x - origin.x, y: start.y - origin.y, strokeCap: both ? 'ARROW_LINES' : 'NONE' },
      { x: end.x - origin.x, y: end.y - origin.y, strokeCap: 'ARROW_LINES' },
    ],
    segments: [{ start: 0, end: 1 }],
  });
  line.x = origin.x;
  line.y = origin.y;
  line.strokes = paint('707070');
  line.strokeWeight = 2;
  const chip = stack(parent, label, 'HORIZONTAL', 0);
  chip.fills = paint('FFFFFF');
  chip.paddingLeft = chip.paddingRight = 6;
  text(chip, label, 12, '333333');
  chip.x = (start.x + end.x) / 2 - chip.width / 2;
  chip.y = (start.y + end.y) / 2 - chip.height / 2;
};

const drawContext = async () => {
  const frame = board('C4 1 - Contexto', 0, 1800, 900, 'C4 · Nível 1 · Contexto', 'Quem usa a plataforma e de quais sistemas externos ela depende.');
  const customer = box(frame, 'person', 200, 130, 'Cliente', '[Pessoa]', 'Pede pelo site da loja');
  const admin = box(frame, 'person', 750, 130, 'Admin da loja', '[Pessoa]', 'Cuida do cardápio e dos pedidos');
  const owner = box(frame, 'person', 1300, 130, 'Dono da plataforma', '[Pessoa]', 'Cadastra, ativa e bloqueia lojas');
  const system = box(frame, 'system', 650, 420, 'Plataforma de pedidos', '[Sistema]', 'Um site por loja, um admin único e um banco por loja', 500, 150);
  const google = box(frame, 'external', 90, 720, 'Google', '[Sistema externo]', 'Login social');
  const mercadoPago = box(frame, 'external', 530, 720, 'Mercado Pago', '[Sistema externo]', 'Pix e cartão, na conta de cada loja');
  const geo = box(frame, 'external', 970, 720, 'Geolocalização', '[Sistema externo · a definir]', 'Distância para a taxa de entrega');
  const mail = box(frame, 'external', 1410, 720, 'Envio de e-mail', '[Sistema externo · a definir]', 'Verificação e recuperação de senha');
  await link(frame, customer, system, 'compra e acompanha');
  await link(frame, admin, system, 'gerencia a loja');
  await link(frame, owner, system, 'administra as lojas');
  await link(frame, system, google, 'autentica');
  await link(frame, system, mercadoPago, 'cobra · recebe webhook', true);
  await link(frame, system, geo, 'calcula distância');
  await link(frame, system, mail, 'envia e-mails');
  return frame;
};

const drawContainers = async () => {
  const frame = board('C4 2 - Containers', 1000, 2000, 1200, 'C4 · Nível 2 · Containers', "Proxy HTTPS (Let's Encrypt) na frente de tudo; ele também serve a página estática de manutenção.");
  const customer = box(frame, 'person', 850, 110, 'Cliente', '[Pessoa]', 'Compra', 300, 90);
  const site = box(frame, 'container', 850, 270, 'Site da loja', '[React + Vite · um por loja]', 'Cardápio, carrinho, pagamento e acompanhamento');
  const auth = box(frame, 'container', 450, 520, 'Serviço de auth', '[pasta auth/]', 'Login em domínio único, senha com argon2id, sessão e tokens');
  const api = box(frame, 'container', 1250, 520, 'API', '[NestJS · GraphQL]', 'Escolhe o banco pelo token, calcula preço, reserva estoque e expira pedidos');
  const admin = box(frame, 'container', 850, 770, 'Admin', '[React + Vite]', 'Cardápio, pedidos, entrega e lojas');
  const storeAdmin = box(frame, 'person', 620, 1030, 'Admin da loja', '[Pessoa]', 'Gerencia a loja', 300, 90);
  const platformAdmin = box(frame, 'person', 1080, 1030, 'Dono da plataforma', '[Pessoa]', 'Gerencia as lojas', 300, 90);
  const google = box(frame, 'external', 30, 300, 'Google', '[Externo]', 'Login social');
  const mail = box(frame, 'external', 30, 520, 'Envio de e-mail', '[Externo · a definir]', 'Verificação e senha');
  const authDb = box(frame, 'data', 30, 740, 'Banco auth', '[PostgreSQL]', 'Usuários, sessões e tokens');
  const mercadoPago = box(frame, 'external', 1670, 230, 'Mercado Pago', '[Externo]', 'Cobrança e webhook por loja');
  const geo = box(frame, 'external', 1670, 420, 'Geolocalização', '[Externo · a definir]', 'Distância');
  const platformDb = box(frame, 'data', 1670, 640, 'Banco platform', '[PostgreSQL]', 'Lojas e credenciais criptografadas');
  const storeDb = box(frame, 'data', 1670, 850, 'Banco da loja', '[PostgreSQL · um por loja]', 'Cardápio, pedidos e pagamentos');
  await link(frame, customer, site, 'usa');
  await link(frame, storeAdmin, admin, 'usa');
  await link(frame, platformAdmin, admin, 'usa');
  await link(frame, site, auth, 'login');
  await link(frame, site, api, 'GraphQL');
  await link(frame, admin, auth, 'login');
  await link(frame, admin, api, 'GraphQL');
  await link(frame, auth, google, 'OAuth');
  await link(frame, auth, mail, 'envia');
  await link(frame, auth, authDb, 'lê e grava');
  await link(frame, api, mercadoPago, 'cobra · webhook', true);
  await link(frame, api, geo, 'consulta');
  await link(frame, api, platformDb, 'lê a loja');
  await link(frame, api, storeDb, 'lê e grava');
  return frame;
};

const stickyKinds = {
  actor: ['FFF3A6', 'Ator'],
  cmd: ['A8D4FF', 'Comando'],
  agg: ['FFE066', 'Agregado'],
  evt: ['FFB366', 'Evento'],
  pol: ['D9B8FF', 'Política'],
  ext: ['FFC2D9', 'Sistema externo'],
  read: ['B9EBB0', 'Leitura'],
  hot: ['FF8A80', 'Ponto em aberto'],
};

const sticky = (parent, kind, label) => {
  const [color, title] = stickyKinds[kind];
  const node = stack(parent, `${title}: ${label}`, 'VERTICAL', 4);
  node.fills = paint(color);
  node.cornerRadius = 4;
  fix(node, 150, 100, 10);
  centered(node, title.toUpperCase(), 9, '1A1A1A', 'Semi Bold');
  centered(node, label, 13, '1A1A1A', 'Regular');
};

const lanes = [
  ['Conta', 'actor:Cliente|cmd:Cadastrar conta|agg:Usuário|evt:Conta criada|pol:Enviar verificação|ext:Envio de e-mail|evt:E-mail verificado|cmd:Entrar (senha ou Google)|evt:Sessão iniciada'],
  ['Cardápio', 'actor:Admin da loja|cmd:Editar cardápio|agg:Produto e grupos de opções|evt:Cardápio alterado|pol:Atualizar cache|read:Cardápio do site|cmd:Pausar produto|evt:Produto pausado'],
  ['Pedido e pagamento', 'actor:Cliente|cmd:Fazer pedido|agg:Pedido|evt:Estoque reservado|evt:Pedido criado|pol:Gerar cobrança com prazo|ext:Mercado Pago|evt:Pagamento confirmado (webhook)|pol:Mandar para a cozinha'],
  ['Cozinha e entrega', 'read:Fila de pedidos|actor:Admin da loja|cmd:Avançar status|agg:Pedido|evt:Pedido em preparo|evt:Pedido pronto ou saiu para entrega|evt:Pedido concluído|read:Acompanhamento do cliente'],
  ['Exceções', 'evt:Prazo de pagamento vencido|pol:Cancelar pedido|evt:Estoque devolvido|evt:Pagamento chegou atrasado|pol:Reservar de novo; sem estoque, estornar|actor:Admin da loja|cmd:Recusar pedido pago|evt:Estorno solicitado|ext:Mercado Pago|evt:Pedido estornado'],
  ['Plataforma', 'actor:Dono da plataforma|cmd:Cadastrar loja|agg:Loja|evt:Loja cadastrada|pol:Criar banco da loja|evt:Banco criado|cmd:Bloquear loja|evt:Loja bloqueada'],
  ['Em aberto', 'hot:Nome do produto|hot:Login em domínio único com a cara de cada loja|hot:Confirmação de idade para bebida alcoólica|hot:Dono com duas lojas usa duas contas?|hot:Qual tecnologia de cache?|hot:Provedor de e-mail e de geolocalização'],
];

const drawEventStorming = () => {
  const frame = board('Event Storming', 2300, 3200, 1300, 'Event Storming', 'Leitura da esquerda para a direita.');
  const legend = stack(frame, 'Legenda', 'HORIZONTAL', 12);
  Object.assign(legend, { x: 32, y: 100 });
  Object.entries(stickyKinds).forEach(([kind, [, title]]) => sticky(legend, kind, title));
  lanes.forEach(([name, sequence], index) => {
    const y = 230 + index * 150;
    Object.assign(text(frame, name, 18, '1A1A1A', 'Bold'), { x: 32, y: y + 38 });
    const lane = stack(frame, name, 'HORIZONTAL', 12);
    Object.assign(lane, { x: 260, y });
    sequence.split('|').forEach((item) => sticky(lane, ...item.split(':')));
  });
  const widest = Math.max(...frame.children.map((child) => child.x + child.width));
  frame.resize(widest + 32, 230 + lanes.length * 150 + 20);
  return frame;
};

const run = async () => {
  await Promise.all(['Regular', 'Semi Bold', 'Bold'].map((style) => figma.loadFontAsync({ family: 'Inter', style })));
  let page = figma.root.children.find((child) => child.name === 'Arquitetura');
  if (page) {
    await page.loadAsync();
    if (page.children.length) throw new Error('A página "Arquitetura" já tem conteúdo.');
  } else {
    page = figma.createPage();
    page.name = 'Arquitetura';
  }
  await figma.setCurrentPageAsync(page);
  const frames = [await drawContext(), await drawContainers(), drawEventStorming()];
  figma.viewport.scrollAndZoomIntoView(frames);
};

run().then(
  () => figma.closePlugin('C4 e Event Storming criados.'),
  (error) => figma.closePlugin(error.message),
);
