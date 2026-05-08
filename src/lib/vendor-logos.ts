/**
 * Client-side mapping from vendor `id` → imported logo asset.
 * Add new entries as logos become available. Keeping this client-side
 * (rather than in the DB) lets us use Vite asset imports for hashing & caching.
 */

import beckhoffLogo from '../assets/Logo/Beckhoff.png';

export const vendorLogos: Record<string, string> = {
  beckhoff: beckhoffLogo,
};

export function getVendorLogo(vendorId: string): string | undefined {
  return vendorLogos[vendorId];
}
