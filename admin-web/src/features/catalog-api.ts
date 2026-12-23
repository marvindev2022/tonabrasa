import { request } from '../../../store-web/src/features/api';
import { accessToken } from '../../../store-web/src/features/session';

export interface Category {
  id: string;
  name: string;
  active: boolean;
  isSides: boolean;
  isByWeight: boolean;
}

export interface ComboItem {
  productId: string;
  quantity: number;
}

export interface ProductData {
  categoryId: string;
  name: string;
  description: string;
  highlight: string;
  photoUrl: string | null;
  priceCents: number;
  promoPriceCents: number | null;
  dailyLimit: number | null;
  featured: boolean;
  minStock: number | null;
  costCents: number | null;
  sidesIncluded: number;
  comboItems: ComboItem[];
}

export interface Purchase {
  purchaseUnit: 'un' | 'kg' | 'l' | 'pct';
  purchaseCents: number | null;
  portionSize: number;
  packSize: number;
}

export interface Product extends ProductData, Purchase {
  id: string;
  paused: boolean;
  stockQty: number | null;
}

export interface Catalog {
  categories: Category[];
  products: Product[];
}

export const fetchCatalog = () =>
  request<Catalog>(
    '{ categories { id name active isSides isByWeight } products { id categoryId name description highlight photoUrl priceCents promoPriceCents dailyLimit stockQty featured minStock costCents sidesIncluded purchaseUnit purchaseCents portionSize packSize paused comboItems { productId quantity } } }',
  );

export const saveProduct = (id: string | null, input: ProductData) =>
  id
    ? updateProduct(id, input)
    : request('mutation ($input: CreateProductInput!) { createProduct(input: $input) { id } }', {
        input,
      });

export const updateProduct = (id: string, input: Partial<ProductData & Purchase> & { paused?: boolean }) =>
  request(
    'mutation ($id: ID!, $input: UpdateProductInput!) { updateProduct(id: $id, input: $input) { id } }',
    { id, input },
  );

export const deleteProduct = (id: string) =>
  request('mutation ($id: ID!) { deleteProduct(id: $id) }', { id });

export const reorderCategories = (ids: string[]) =>
  request('mutation ($ids: [ID!]!) { reorderCategories(ids: $ids) { id } }', { ids });

export const createCategory = (name: string) =>
  request('mutation ($input: CreateCategoryInput!) { createCategory(input: $input) { id } }', {
    input: { name },
  });

export const updateCategory = (id: string, input: { name?: string; active?: boolean; isSides?: boolean; isByWeight?: boolean }) =>
  request(
    'mutation ($id: ID!, $input: UpdateCategoryInput!) { updateCategory(id: $id, input: $input) { id } }',
    { id, input },
  );

const MAX_SIDE = 1000;

export const uploadPhoto = async (file: File): Promise<string> => {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const body = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
  const response = await fetch(new URL('/uploads', import.meta.env.VITE_API_URL), {
    method: 'POST',
    headers: { 'content-type': 'image/jpeg', authorization: `Bearer ${await accessToken()}` },
    body,
  });
  if (!response.ok) throw new Error('Não foi possível enviar a foto.');
  return ((await response.json()) as { url: string }).url;
};
