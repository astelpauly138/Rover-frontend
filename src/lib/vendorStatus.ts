// ============================================================
// Vendor Status — persists per-vendor active/inactive state
// in localStorage so deactivated vendors are excluded from
// product listings and document generation prompts.
// ============================================================

const VENDOR_STATUS_KEY = 'rover-iq-vendor-status';

/** Map of vendorId → isActive. Missing key means active (default). */
export type VendorStatusMap = Record<string, boolean>;

export function loadVendorStatus(): VendorStatusMap {
  try {
    const raw = localStorage.getItem(VENDOR_STATUS_KEY);
    return raw ? (JSON.parse(raw) as VendorStatusMap) : {};
  } catch {
    return {};
  }
}

export function saveVendorStatus(status: VendorStatusMap): void {
  localStorage.setItem(VENDOR_STATUS_KEY, JSON.stringify(status));
}

/** A vendor is active unless explicitly set to false. */
export function isVendorActive(vendorId: string, status: VendorStatusMap): boolean {
  return status[vendorId] !== false;
}

export function setVendorActive(
  vendorId: string,
  active: boolean,
  status: VendorStatusMap,
): VendorStatusMap {
  return { ...status, [vendorId]: active };
}

/** Returns the set of all active vendor IDs given the full list of vendor IDs. */
export function getActiveVendorIds(
  allVendorIds: string[],
  status: VendorStatusMap,
): Set<string> {
  return new Set(allVendorIds.filter((id) => isVendorActive(id, status)));
}
