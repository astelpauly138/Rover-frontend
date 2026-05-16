-- Migration: fix search_retrofittable_products to use trigram indexes.
--
-- Same anti-pattern as the 0005 fix to search_products_trgm: the original
-- definition (in 0004_retrofit_suggestions.sql) has `coalesce(p.description,
-- '')` in the WHERE clause, which blocks the trigram GIN index on description
-- from being used. With an OR chain, when any branch can't use an index the
-- planner falls back to a full sequential scan.
--
-- Fix: drop the coalesce in WHERE (NULL ilike anything → NULL → false, so
-- rows with no description simply don't match via the description column —
-- they can still match via name or manufacturer_part_number). Keep coalesce
-- in the SELECT so similarity() ranking stays safe against NULL description.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

create or replace function public.search_retrofittable_products(
  p_query text,
  p_limit int default 8
)
returns table (
  id uuid,
  manufacturer_part_number text,
  name text,
  manufacturer_id uuid,
  category_id uuid,
  description text,
  lifecycle text,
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
    greatest(
      similarity(p.name, p_query),
      similarity(p.manufacturer_part_number, p_query),
      similarity(coalesce(p.description, ''), p_query)
    ) as similarity
  from public.products p
  where p.embedding is not null
    and (
      p.name ilike '%' || p_query || '%'
      or p.manufacturer_part_number ilike '%' || p_query || '%'
      or p.description ilike '%' || p_query || '%'
    )
  order by similarity desc, p.name asc
  limit p_limit;
$$;
