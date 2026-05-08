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

export type ProductLifecycle = 'active' | 'end-of-life' | 'discontinued';

export interface Product {
  id: string;
  name: string;
  partNumber: string;
  vendor: string;
  category: string;
  description: string;
  specs: TechSpec[];
  inStock: boolean;
  tags: string[];
  /** Price in the source currency (AED for Beckhoff). Optional — omit when unavailable. */
  price?: number;
  /** ISO currency code matching `price`. Defaults to USD if omitted. */
  priceCurrency?: 'USD' | 'EUR' | 'AED';
  lifecycle: ProductLifecycle;
}

export type InventoryView = 'vendor' | 'category' | 'all';
