-- Migration: Project Studio storage bucket "rover" + RLS for the logos/ folder.
--
-- Pairs with 0007_project_studio.sql. The company_profiles table stores the
-- logo URL; the actual image lives in Supabase Storage at:
--
--   rover/logos/{user_id}/logo.{ext}
--
-- The bucket is named "rover" so the same bucket can later hold other Project
-- Studio assets too (e.g. rover/exports/, rover/datasheets/). For now only the
-- logos/ subfolder is policy-scoped to authenticated users.
--
-- The bucket is public-read so PDF generators and <img> tags can embed each
-- logo over plain HTTPS without needing a signed URL. Writes are restricted
-- by path: a user can only write into rover/logos/{their_own_user_id}/...
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.

-- =============================================================================
-- 1. Create the bucket "rover" (1 MB per file, image MIME types only)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rover',
  'rover',
  true,
  1048576,  -- 1 MB
  array['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
)
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- =============================================================================
-- 2. RLS policies — scope all writes to rover/logos/{auth.uid()}/...
-- =============================================================================
--
-- storage.foldername(name) returns the path components as a text array.
-- For a file at "logos/abc-123/logo.png":
--   foldername(name) = {'logos', 'abc-123'}
--   [1] = 'logos'
--   [2] = 'abc-123'  ← the user_id we check against auth.uid()

drop policy if exists "rover public read"          on storage.objects;
drop policy if exists "rover owner upload logos"   on storage.objects;
drop policy if exists "rover owner update logos"   on storage.objects;
drop policy if exists "rover owner delete logos"   on storage.objects;

-- Anyone (including unauthenticated browsers fetching the public URL) can
-- read any file in the rover bucket. This is what makes the logo URL
-- embeddable in <img> tags inside PDFs.
create policy "rover public read"
  on storage.objects for select
  using (bucket_id = 'rover');

-- Authenticated users can upload only into rover/logos/{their_user_id}/...
create policy "rover owner upload logos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'rover'
    and (storage.foldername(name))[1] = 'logos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "rover owner update logos"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'rover'
    and (storage.foldername(name))[1] = 'logos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "rover owner delete logos"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'rover'
    and (storage.foldername(name))[1] = 'logos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );
