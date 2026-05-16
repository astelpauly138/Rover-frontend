// ============================================================
// useCompanyProfile — Supabase-backed company profile.
// Replaces the old localStorage 'rover-iq-company' key.
// Backend: GET / PUT /api/company-profile (JWT-required, IDOR-safe).
// Logo: uploaded directly to Supabase Storage bucket 'rover'.
// ============================================================

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import { authHeaders } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_COMPANY_PROFILE,
  type CompanyProfile,
} from '../../types/company-profile';

// ── Wire format (snake_case, matches the backend Pydantic schema) ─────────

interface CompanyProfileRow {
  user_id?: string;
  company_name?: string | null;
  tagline?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  logo_url?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  country?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  registration_no?: string | null;
  authorized_name?: string | null;
  authorized_title?: string | null;
  updated_at?: string;
}

// ── Client-only preference (not persisted server-side) ────────────────────
// `useAutoColors` is a UX toggle — when on, dropping a logo auto-fills the
// brand colors. It belongs on the device, not the user record.

const AUTO_COLORS_KEY = 'rover-iq-company-auto-colors';

function loadAutoColorsPref(): boolean {
  try {
    return localStorage.getItem(AUTO_COLORS_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveAutoColorsPref(b: boolean): void {
  try {
    localStorage.setItem(AUTO_COLORS_KEY, String(b));
  } catch {
    /* ignore */
  }
}

// ── Mapping ───────────────────────────────────────────────────────────────

function rowToProfile(row: CompanyProfileRow | null): CompanyProfile {
  if (!row) return { ...DEFAULT_COMPANY_PROFILE, useAutoColors: loadAutoColorsPref() };
  return {
    companyName    : row.company_name    ?? '',
    tagline        : row.tagline         ?? '',
    addressLine1   : row.address_line1   ?? '',
    addressLine2   : row.address_line2   ?? '',
    city           : row.city            ?? '',
    country        : row.country         ?? DEFAULT_COMPANY_PROFILE.country,
    phone          : row.phone           ?? '',
    email          : row.email           ?? '',
    website        : row.website         ?? '',
    registrationNo : row.registration_no ?? '',
    // The "logoDataUrl" field now holds the public Supabase Storage URL.
    // <img src="..."> works the same for a URL or a data URL, so the rest
    // of the UI (preview, PDF generator) is unchanged.
    logoDataUrl    : row.logo_url        ?? '',
    primaryColor   : row.primary_color   ?? DEFAULT_COMPANY_PROFILE.primaryColor,
    secondaryColor : row.secondary_color ?? DEFAULT_COMPANY_PROFILE.secondaryColor,
    useAutoColors  : loadAutoColorsPref(),
  };
}

function profileToRow(p: CompanyProfile): CompanyProfileRow {
  return {
    company_name    : p.companyName,
    tagline         : p.tagline,
    primary_color   : p.primaryColor,
    secondary_color : p.secondaryColor,
    logo_url        : p.logoDataUrl,
    address_line1   : p.addressLine1,
    address_line2   : p.addressLine2,
    city            : p.city,
    country         : p.country,
    phone           : p.phone,
    email           : p.email,
    website         : p.website,
    registration_no : p.registrationNo,
  };
}

// ── Hooks ─────────────────────────────────────────────────────────────────

/** Reads the caller's company profile from the backend. Returns DEFAULT until
 *  the request resolves; falls back to DEFAULT if the user has no row yet. */
export function useCompanyProfile() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['company-profile', user?.id],
    queryFn: async () => {
      const res = await fetch(`${env.apiUrl}/api/company-profile`, {
        headers: await authHeaders(),
      });
      if (!res.ok) throw new Error(`Failed to load company profile (${res.status})`);
      const row = (await res.json()) as CompanyProfileRow | null;
      return rowToProfile(row);
    },
    enabled: Boolean(user),
    staleTime: 60_000,
  });
}

/** Saves the profile via PUT /api/company-profile and updates the query cache. */
export function useSaveCompanyProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (profile: CompanyProfile) => {
      // Persist the client-only auto-colors toggle separately.
      saveAutoColorsPref(profile.useAutoColors);

      const res = await fetch(`${env.apiUrl}/api/company-profile`, {
        method: 'PUT',
        headers: {
          ...(await authHeaders()),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profileToRow(profile)),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { detail?: string };
        throw new Error(err.detail ?? `Failed to save company profile (${res.status})`);
      }
      const row = (await res.json()) as CompanyProfileRow;
      // Re-apply the client-only flag so the returned profile is fully populated.
      return { ...rowToProfile(row), useAutoColors: profile.useAutoColors };
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(['company-profile', user?.id], saved);
    },
  });
}

// ── Logo upload ───────────────────────────────────────────────────────────

/**
 * Upload a logo image via the backend at POST /api/company-profile/logo.
 *
 * The backend forwards the bytes to Supabase Storage using the service-role
 * key, so the browser never holds that key. The backend also derives the
 * destination path (rover/logos/{user_id}/logo.{ext}) from the JWT — the
 * `userId` arg here is unused, kept only for call-site backward compat.
 *
 * Returns the public URL with a cache-busting query so the browser/CDN
 * doesn't keep showing the old image after a replace.
 *
 * Throws on upload failure (size limit, unsupported extension, etc.).
 */
export async function uploadCompanyLogo(
  _userId: string,  // unused — backend derives user_id from the JWT
  file: File,
): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);

  // NB: don't set Content-Type — the browser sets `multipart/form-data;
  // boundary=...` automatically. authHeaders() only returns Authorization +
  // Accept, so passing it directly is safe.
  const res = await fetch(`${env.apiUrl}/api/company-profile/logo`, {
    method: 'POST',
    headers: await authHeaders(),
    body: fd,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail ?? `logo upload failed (${res.status})`);
  }
  const json = (await res.json()) as { url: string };
  return json.url;
}
