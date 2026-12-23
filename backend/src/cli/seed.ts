import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const photos = process.env.SEED_PHOTOS_URL ?? 'http://localhost:5000/photos';

type SeedProduct = [
  name: string,
  description: string,
  highlight: string,
  priceCents: number,
  photo: string | null,
  stockQty?: number,
];

const ADULT = 'Somente maiores de 18';

const menu: { name: string; products: SeedProduct[] }[] = [
  {
    name: 'Espetos',
    products: [
      ['Carne', 'Alcatra, com farofa', 'Na brasa agora', 1000, 'beef-skewer'],
      ['Frango', 'Peito temperado na casa', 'Na brasa agora', 900, 'chicken-skewer'],
      ['Linguiça', 'Toscana na brasa', 'Na brasa agora', 900, 'sausage'],
      ['Queijo coalho', 'Com melaço opcional', '', 1100, 'coalho-cheese'],
      ['Coração', 'Coração de frango no sal grosso', '', 1000, 'chicken-hearts'],
      ['Kafta', 'Carne moída com hortelã', '', 1000, 'kafta'],
      ['Medalhão de frango', 'Frango envolto em bacon', '', 1200, 'chicken-medallion', 3],
      ['Pão de alho', 'Recheado e tostado na brasa', '', 800, 'garlic-bread'],
    ],
  },
  {
    name: 'Cortes na brasa',
    products: [
      ['Picanha', '300 g, com vinagrete e farofa', 'Mais pedido', 5900, 'picanha'],
      ['Maminha', '300 g, macia e suculenta', '', 4600, 'maminha'],
      ['Fraldinha', '300 g, com chimichurri', '', 4400, 'flank-steak'],
      ['Costela', '500 g, assada lentamente', '', 5200, 'beef-ribs', 0],
      ['Cupim', '300 g, desfiando', '', 4800, 'cupim'],
    ],
  },
  {
    name: 'Porções',
    products: [
      ['Contrafilé', 'Com mandioca frita · serve 2 a 3 pessoas', '', 4200, 'sirloin-platter'],
      ['Mista da casa', 'Carne, frango e linguiça · serve 3 a 4 pessoas', '', 5500, 'mixed-platter'],
      ['Mandioca frita', 'Sequinha, com manteiga de garrafa · serve 2 pessoas', '', 2400, 'fried-cassava'],
      ['Linguiça acebolada', 'Toscana fatiada com cebola · serve 2 a 3 pessoas', '', 3400, 'onion-sausage'],
    ],
  },
  {
    name: 'Acompanhamentos',
    products: [
      ['Vinagrete', 'Tomate, cebola e pimentão · pote 200 g', '', 600, 'vinaigrette'],
      ['Molho à campanha', 'Pote 200 g', '', 600, 'campanha-sauce'],
      ['Arroz branco', 'Porção individual', '', 800, 'white-rice'],
      ['Farofa da casa', 'Com bacon · pote 200 g', '', 700, 'farofa'],
      ['Salpicão', 'Frango desfiado e batata palha · pote 250 g', '', 1200, 'salpicao'],
    ],
  },
  {
    name: 'Bebidas',
    products: [
      ['Suco de laranja', 'Natural, 400 ml', 'Feito na hora', 900, 'orange-juice'],
      ['Suco de maracujá', 'Natural, 400 ml', 'Feito na hora', 900, 'passion-fruit-juice'],
      ['Limonada suíça', 'Cremosa, 400 ml', 'Feito na hora', 1000, 'swiss-lemonade'],
    ],
  },
  {
    name: 'Drinks',
    products: [
      ['Caipirinha de morango', '300 ml · contém álcool', ADULT, 1800, 'strawberry-caipirinha'],
      ['Caipirinha de limão', '300 ml · contém álcool', ADULT, 1600, 'lime-caipirinha'],
      ['Caipirinha de maracujá', '300 ml · contém álcool', ADULT, 1800, 'passion-fruit-caipirinha'],
      ['Gin tônica', '350 ml · contém álcool', ADULT, 2400, 'gin-tonic'],
      ['Mojito', '350 ml · contém álcool', ADULT, 2200, 'mojito'],
    ],
  },
  {
    name: 'Refrigerantes e águas',
    products: [
      ['Coca-Cola', 'Lata 350 ml', '', 600, 'cola'],
      ['Coca-Cola Zero', 'Lata 350 ml', '', 600, 'cola-zero'],
      ['Guaraná Antarctica', 'Lata 350 ml', '', 600, 'guarana'],
      ['Fanta Laranja', 'Lata 350 ml', '', 600, 'orange-soda'],
      ['Sprite', 'Lata 350 ml', '', 600, 'lemon-soda'],
      ['Guaravita', 'Copo 290 ml', '', 300, 'guarana-cup'],
      ['Guaraviton', 'Garrafa 500 ml', '', 700, 'herbal-guarana'],
      ['Água mineral', 'Sem gás, 500 ml', '', 400, 'still-water'],
      ['Água com gás', '500 ml', '', 450, 'sparkling-water'],
    ],
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

for (const [categoryPosition, { name, products }] of menu.entries()) {
  const category =
    (await prisma.category.findFirst({ where: { name } })) ??
    (await prisma.category.create({ data: { name, position: categoryPosition } }));

  for (const [position, product] of products.entries()) {
    const [productName, description, highlight, priceCents, photo, stockQty] = product;
    if (await prisma.product.findFirst({ where: { name: productName } })) continue;
    await prisma.product.create({
      data: {
        categoryId: category.id,
        position,
        name: productName,
        description,
        highlight,
        priceCents,
        stockQty,
        photoUrl: photo && `${photos}/${photo}.jpg`,
      },
    });
  }
}
await prisma.deliveryZone.createMany({
  data: [
    { neighborhood: 'Imbariê', feeCents: 500 },
    { neighborhood: 'Jardim Anhangá', feeCents: 500 },
    { neighborhood: 'Morabi', feeCents: 500 },
    { neighborhood: 'Nova Campinas', feeCents: 500 },
    { neighborhood: 'Jardim Imbariê', feeCents: 500 },
    { neighborhood: 'Parada Angélica', feeCents: 800 },
    { neighborhood: 'Santa Lúcia', feeCents: 800 },
    { neighborhood: 'Santa Cruz da Serra', feeCents: 1200 },
    { neighborhood: 'Figueira', feeCents: 1200 },
    { neighborhood: 'Piabetá', feeCents: 1200 },
  ],
  skipDuplicates: true,
});
process.stdout.write('Menu seeded.\n');

await prisma.$disconnect();
