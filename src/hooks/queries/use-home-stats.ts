import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { env } from '../../config/env';

const API_BASE = env.apiUrl;

// Catalog data changes rarely; keep it cached for 5 minutes.
const CATALOG_STALE_MS = 5 * 60_000;
// Search is more dynamic but still fine to cache briefly to dedupe back-button.
const SEARCH_STALE_MS = 30_000;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HomeStats {
  product_count: number;
  vendor_count: number;
  category_count: number;
}

export interface CategoryItem {
  id: string;
  name: string;
}

export interface ManufacturerWithCount {
  id: string;
  name: string;
  product_count: number;
  // Top 3 category names for this brand by product count — preview shown
  // under the brand name on the inventory landing page. Always present;
  // empty array if the brand has no products.
  top_categories: string[];
}

export interface CategoryWithCount {
  id: string;
  name: string;
  product_count: number;
}

export interface ManufacturerCategoryWithCount {
  id: string;
  name: string;
  description: string | null;
  product_count: number;
}

export interface ProductRow {
  id: string;
  manufacturer_part_number: string;
  name: string;
  description: string;
}

export interface ProductDetail {
  id: string;
  name: string;
  manufacturer_part_number: string;
  manufacturer_id: string;
  category_id: string;
  description: string;
  specifications: Record<string, string> | null;
  lifecycle: string;
  price: number | null;
  currency: string | null;
  in_stock: boolean;
  image_url: string | null;
  datasheet_url: string | null;
  source_url: string | null;
}

export interface SearchResult {
  id: string;
  manufacturer_part_number: string;
  name: string;
  manufacturer_id: string;
}

// ---------------------------------------------------------------------------
// Fetcher — passes AbortSignal so unmounts cancel in-flight requests
// ---------------------------------------------------------------------------

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// Hooks — Homepage
// ---------------------------------------------------------------------------

export function useHomeStats() {
  return useQuery({
    queryKey: ['home', 'stats'],
    queryFn: ({ signal }) => fetchJson<HomeStats>(`${API_BASE}/api/stats`, signal),
    staleTime: CATALOG_STALE_MS,
  });
}

export function useCategoryNames() {
  return useQuery({
    queryKey: ['home', 'categories'],
    queryFn: ({ signal }) => fetchJson<CategoryItem[]>(`${API_BASE}/api/categories`, signal),
    staleTime: CATALOG_STALE_MS,
  });
}

// ---------------------------------------------------------------------------
// Hooks — Inventory grids
// ---------------------------------------------------------------------------

export function useManufacturers() {
  return useQuery({
    queryKey: ['manufacturers'],
    queryFn: ({ signal }) =>
      fetchJson<ManufacturerWithCount[]>(`${API_BASE}/api/manufacturers`, signal),
    staleTime: CATALOG_STALE_MS,
  });
}

export function useCategoriesWithCounts() {
  return useQuery({
    queryKey: ['categories', 'with-counts'],
    queryFn: ({ signal }) =>
      fetchJson<CategoryWithCount[]>(`${API_BASE}/api/categories-with-counts`, signal),
    staleTime: CATALOG_STALE_MS,
  });
}

// ---------------------------------------------------------------------------
// Hooks — Product lists
// ---------------------------------------------------------------------------

export function useAllProducts() {
  return useQuery({
    queryKey: ['products', 'all'],
    queryFn: ({ signal }) => fetchJson<ProductRow[]>(`${API_BASE}/api/products`, signal),
    staleTime: CATALOG_STALE_MS,
  });
}

export function useProductsByManufacturer(
  manufacturerId: string | undefined,
  categoryId?: string,
) {
  return useQuery({
    queryKey: ['products', 'by-manufacturer', manufacturerId, categoryId ?? null],
    queryFn: ({ signal }) => {
      const url = categoryId
        ? `${API_BASE}/api/manufacturers/${manufacturerId}/products?category_id=${categoryId}`
        : `${API_BASE}/api/manufacturers/${manufacturerId}/products`;
      return fetchJson<ProductRow[]>(url, signal);
    },
    enabled: Boolean(manufacturerId),
    staleTime: CATALOG_STALE_MS,
  });
}

// Categories that a single manufacturer has products in — drives the brand
// drilldown page (/inventory/vendor/{id}).
export function useCategoriesByManufacturer(manufacturerId: string | undefined) {
  return useQuery({
    queryKey: ['categories', 'by-manufacturer', manufacturerId],
    queryFn: ({ signal }) =>
      fetchJson<ManufacturerCategoryWithCount[]>(
        `${API_BASE}/api/manufacturers/${manufacturerId}/categories`,
        signal,
      ),
    enabled: Boolean(manufacturerId),
    staleTime: CATALOG_STALE_MS,
  });
}

export function useProductsByCategory(categoryId: string | undefined) {
  return useQuery({
    queryKey: ['products', 'by-category', categoryId],
    queryFn: ({ signal }) =>
      fetchJson<ProductRow[]>(`${API_BASE}/api/categories/${categoryId}/products`, signal),
    enabled: Boolean(categoryId),
    staleTime: CATALOG_STALE_MS,
  });
}

// ---------------------------------------------------------------------------
// Hooks — Product detail
// ---------------------------------------------------------------------------

export function useProductDetail(productId: string | undefined) {
  return useQuery({
    queryKey: ['product', 'detail', productId],
    queryFn: ({ signal }) =>
      fetchJson<ProductDetail>(`${API_BASE}/api/products/${productId}`, signal),
    enabled: Boolean(productId),
    staleTime: CATALOG_STALE_MS,
  });
}

// ---------------------------------------------------------------------------
// Hooks — Search
// ---------------------------------------------------------------------------

export function useProductSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['search', trimmed],
    queryFn: ({ signal }) =>
      fetchJson<SearchResult[]>(`${API_BASE}/api/search?q=${encodeURIComponent(trimmed)}`, signal),
    enabled: trimmed.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: SEARCH_STALE_MS,
  });
}
