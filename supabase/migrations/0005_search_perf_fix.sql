-- Migration: fix search_products_trgm so it actually uses the trigram indexes.
--
-- The original definition (in 0001_perf.sql) had `coalesce(p.description, '')`
-- in the WHERE clause. The trigram GIN index is built on the raw `description`
-- column, not on the coalesce() expression — so the planner couldn't use it,
-- and with an OR chain it fell back to a full sequential scan of products
-- (44k rows → ~3s, sometimes timing out).
--
-- NULL ilike anything → NULL (treated as false in WHERE), so dropping the
-- coalesce is semantically safe: rows with no description simply don't match
-- via the description column. They can still match via name/part_number.
-- The coalesce() stays inside the SELECT so similarity() doesn't see NULL.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

create or replace function public.search_products_trgm(p_query text, p_limit int default 8)
returns table (
  id uuid,
  manufacturer_part_number text,
  name text,
  manufacturer_id uuid,
  category_id uuid,
  description text,
  lifecycle text,
  price numeric,
  currency text,
  in_stock boolean,
  similarity real
)
language sql
stable
as $$
  select
    p.id,
    p.manufacturer_part_number,
    p.name,
    p.manufacturer_id,
    p.category_id,
    p.description,
    p.lifecycle,
    p.price,
    p.currency,
    p.in_stock,
    greatest(
      similarity(p.name, p_query),
      similarity(p.manufacturer_part_number, p_query),
      similarity(coalesce(p.description, ''), p_query)
    ) as similarity
  from public.products p
  where
    p.name ilike '%' || p_query || '%'
    or p.manufacturer_part_number ilike '%' || p_query || '%'
    or p.description ilike '%' || p_query || '%'
  order by similarity desc, p.name asc
  limit p_limit;
$$;
