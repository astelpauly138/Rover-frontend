import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { env } from '../../config/env';

const API_BASE = env.apiUrl;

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
}

export interface CategoryWithCount {
  id: string;
  name: string;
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
}

export interface SearchResult {
  id: string;
  manufacturer_part_number: string;
  name: string;
  manufacturer_id: string;
}

// ---------------------------------------------------------------------------
// Fetchers
// ---------------------------------------------------------------------------

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// Hooks — Homepage
// ---------------------------------------------------------------------------

export function useHomeStats() {
  return useQuery({
    queryKey: ['home', 'stats'],
    queryFn: () => fetchJson<HomeStats>(`${API_BASE}/api/stats`),
  });
}

export function useCategoryNames() {
  return useQuery({
    queryKey: ['home', 'categories'],
    queryFn: () => fetchJson<CategoryItem[]>(`${API_BASE}/api/categories`),
  });
}

// ---------------------------------------------------------------------------
// Hooks — Inventory grids
// ---------------------------------------------------------------------------

export function useManufacturers() {
  return useQuery({
    queryKey: ['manufacturers'],
    queryFn: () => fetchJson<ManufacturerWithCount[]>(`${API_BASE}/api/manufacturers`),
  });
}

export function useCategoriesWithCounts() {
  return useQuery({
    queryKey: ['categories', 'with-counts'],
    queryFn: () => fetchJson<CategoryWithCount[]>(`${API_BASE}/api/categories-with-counts`),
  });
}

// ---------------------------------------------------------------------------
// Hooks — Product lists
// ---------------------------------------------------------------------------

export function useAllProducts() {
  return useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => fetchJson<ProductRow[]>(`${API_BASE}/api/products`),
  });
}

export function useProductsByManufacturer(manufacturerId: string | undefined) {
  return useQuery({
    queryKey: ['products', 'by-manufacturer', manufacturerId],
    queryFn: () => fetchJson<ProductRow[]>(`${API_BASE}/api/manufacturers/${manufacturerId}/products`),
    enabled: Boolean(manufacturerId),
  });
}

export function useProductsByCategory(categoryId: string | undefined) {
  return useQuery({
    queryKey: ['products', 'by-category', categoryId],
    queryFn: () => fetchJson<ProductRow[]>(`${API_BASE}/api/categories/${categoryId}/products`),
    enabled: Boolean(categoryId),
  });
}

// ---------------------------------------------------------------------------
// Hooks — Product detail
// ---------------------------------------------------------------------------

export function useProductDetail(productId: string | undefined) {
  return useQuery({
    queryKey: ['product', 'detail', productId],
    queryFn: () => fetchJson<ProductDetail>(`${API_BASE}/api/products/${productId}`),
    enabled: Boolean(productId),
  });
}

// ---------------------------------------------------------------------------
// Hooks — Search
// ---------------------------------------------------------------------------

export function useProductSearch(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: ['search', trimmed],
    queryFn: () => fetchJson<SearchResult[]>(`${API_BASE}/api/search?q=${encodeURIComponent(trimmed)}`),
    enabled: trimmed.length >= 2,
    placeholderData: keepPreviousData,
  });
}
