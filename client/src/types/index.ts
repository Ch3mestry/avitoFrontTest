export type Category = 'auto' | 'real_estate' | 'electronics';

export type AutoParams = {
  brand?: string;
  model?: string;
  yearOfManufacture?: number;
  transmission?: 'automatic' | 'manual';
  mileage?: number;
  enginePower?: number;
};

export type RealEstateParams = {
  type?: 'flat' | 'house' | 'room';
  address?: string;
  area?: number;
  floor?: number;
};

export type ElectronicsParams = {
  type?: 'phone' | 'laptop' | 'misc';
  brand?: string;
  model?: string;
  condition?: 'new' | 'used';
  color?: string;
};

export type ItemParams = AutoParams | RealEstateParams | ElectronicsParams;

export interface Item {
  id: number;
  category: Category;
  title: string;
  description?: string;
  price: number | null;
  createdAt: string;
  updatedAt: string;
  params: ItemParams;
}

export interface ItemListItem {
  id: number;
  category: Category;
  title: string;
  price: number | null;
  needsRevision: boolean;
}

export interface ItemsResponse {
  items: ItemListItem[];
  total: number;
}

export interface ItemDetail extends Item {
  needsRevision: boolean;
}

export interface ItemUpdatePayload {
  category: Category;
  title: string;
  description?: string;
  price: number;
  params: ItemParams;
}

export type ItemCreatePayload = ItemUpdatePayload;

export interface ItemsQueryParams {
  q?: string;
  limit?: number;
  skip?: number;
  needsRevision?: boolean;
  categories?: Category[];
  sortColumn?: 'title' | 'createdAt';
  sortDirection?: 'asc' | 'desc';
}

export const CATEGORY_LABELS: Record<Category, string> = {
  auto: 'Транспорт',
  real_estate: 'Недвижимость',
  electronics: 'Электроника',
};
