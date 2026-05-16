-- Migration: trigram-indexed search restricted to products that have an
-- embedding column populated. Used by the Retrofit Studio search box's
-- type-ahead — only embeddable products are useful as retrofit candidates.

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
  from public.products p, (select '%' || p_query || '%' as pat) q
  where p.embedding is not null
    and (
      p.name ilike q.pat
      or p.manufacturer_part_number ilike q.pat
      or coalesce(p.description, '') ilike q.pat
    )
  order by similarity desc, p.name asc
  limit p_limit;
$$;
