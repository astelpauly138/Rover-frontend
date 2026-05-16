export interface Vendor {
  id: string;
  name: string;
  accentColor: string;
  description: string;
  logo?: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface TechSpec {
  label: string;
  value: string;
}

export type ProductLifecycle = 'active' | 'end-of-life' | 'discontinued' | 'unknown';

export interface Product {
  id: string;
  name: string;
  partNumber: string;
  /** manufacturer_id from the products table. */
  vendor: string;
  category: string;
  description: string;
  specs: TechSpec[];
  inStock: boolean;
  /** Price in the source currency. Optional — omit when unavailable. */
  price?: number;
  /** ISO currency code matching `price`. */
  priceCurrency?: 'USD' | 'EUR' | 'AED';
  lifecycle: ProductLifecycle;
}

export type InventoryView = 'vendor' | 'category' | 'all';
