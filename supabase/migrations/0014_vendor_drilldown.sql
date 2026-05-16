-- 0014_vendor_drilldown.sql
--
-- Brand → category → product drilldown.
--
-- 1. get_manufacturers_with_counts() now also returns top_categories text[]
--    (top 3 category names by product count for each brand) so the inventory
--    landing page can preview categories under each brand without N+1
--    round-trips.
--
-- 2. New RPC get_categories_by_manufacturer(p_manufacturer_id) — returns the
--    categories that brand has products in, with product counts. Powers the
--    /inventory/vendor/{id} drilldown page.
--
-- The existing /api/manufacturers/{id}/products endpoint is extended in the
-- backend with an optional category_id query param; no SQL change needed
-- for that since PostgREST handles the filter on the products table.

-- ---------------------------------------------------------------------------
-- get_manufacturers_with_counts — add top_categories
-- ---------------------------------------------------------------------------
-- Drop first: CREATE OR REPLACE can't change a function's return type
-- (Postgres error 42P13). The signature gains a top_categories text[] column.

drop function if exists public.get_manufacturers_with_counts();

create or replace function public.get_manufacturers_with_counts()
returns table (
  id uuid,
  name text,
  product_count bigint,
  top_categories text[]
)
language sql
stable
as $$
  with mfr_cat_counts as (
    select
      p.manufacturer_id,
      c.name as category_name,
      count(*) as cat_count,
      row_number() over (
        partition by p.manufacturer_id
        order by count(*) desc, c.name asc
      ) as rn
    from public.products p
    join public.categories c on c.id = p.category_id
    group by p.manufacturer_id, c.name
  )
  select
    m.id,
    m.name,
    count(p.id) as product_count,
    coalesce(
      (
        select array_agg(category_name order by rn)
        from mfr_cat_counts mc
        where mc.manufacturer_id = m.id
          and mc.rn <= 3
      ),
      '{}'::text[]
    ) as top_categories
  from public.manufacturers m
  join public.products p on p.manufacturer_id = m.id
  group by m.id, m.name
  order by m.name;
$$;

-- ---------------------------------------------------------------------------
-- get_categories_by_manufacturer — drilldown page
-- ---------------------------------------------------------------------------

create or replace function public.get_categories_by_manufacturer(
  p_manufacturer_id uuid
)
returns table (
  id uuid,
  name text,
  description text,
  product_count bigint
)
language sql
stable
as $$
  select
    c.id,
    c.name,
    c.description,
    count(p.id) as product_count
  from public.categories c
  join public.products p on p.category_id = c.id
  where p.manufacturer_id = p_manufacturer_id
  group by c.id, c.name, c.description
  order by c.name;
$$;
