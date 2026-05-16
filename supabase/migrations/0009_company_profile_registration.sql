-- Migration: add `registration_no` column to company_profiles.
--
-- The Company Profile page has a "Registration No." field (DED-12345 etc.)
-- but 0007 didn't include the column. This adds it.
--
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run.
-- Idempotent — safe to re-run.

alter table public.company_profiles
  add column if not exists registration_no text;
