import { useMemo } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { useVendors } from '../../hooks/queries/use-vendors';
import type { Product } from '../../types';

export interface FilterState {
  vendor: string | null;
  screenSize: string | null;
  touchType: string | null;
  formFactor: string | null;
  lifecycle: string | null;
}

interface ProductFiltersProps {
  products: Product[];
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
}

// Extract screen size from product name or specs (e.g., "7-inch", "15.6-inch display")
function extractScreenSize(product: Product): string | null {
  // Check product name first
  const nameMatch = product.name.match(/(\d+(?:\.\d+)?)[- ]?inch/i);
  if (nameMatch) return `${nameMatch[1]}"`;

  // Check specs for display size
  for (const spec of product.specs) {
    const label = spec.label.toLowerCase();
    if (label.includes('display') || label.includes('screen')) {
      const sizeMatch = spec.value.match(/(\d+(?:\.\d+)?)[""''\s-]*(?:inch|"|'')/i);
      if (sizeMatch) return `${sizeMatch[1]}"`;
      // Also try patterns like "7-inch" or "15.6-inch"
      const altMatch = spec.value.match(/(\d+(?:\.\d+)?)[- ]?inch/i);
      if (altMatch) return `${altMatch[1]}"`;
    }
  }

  return null;
}

function extractTouchType(product: Product): string | null {
  if (product.tags.includes('multi-touch')) return 'Multi-touch';
  if (product.tags.includes('single-touch')) return 'Single-touch';

  for (const spec of product.specs) {
    const val = spec.value.toLowerCase();
    if (val.includes('multi-touch') || val.includes('multi-finger')) return 'Multi-touch';
    if (val.includes('single-touch') || val.includes('resistive')) return 'Single-touch';
  }
  return null;
}

function extractFormFactor(product: Product): string | null {
  if (product.tags.includes('built-in')) return 'Built-in';
  if (product.tags.includes('mounting-arm')) return 'Mounting arm';
  return null;
}

function extractLifecycle(product: Product): string {
  return product.lifecycle === 'active' ? 'Active' : product.lifecycle === 'end-of-life' ? 'End of Life' : 'Discontinued';
}

export function ProductFilters({ products, filters, onFilterChange }: ProductFiltersProps) {
  const { data: allVendors = [] } = useVendors();

  // Derive available filter options from the product set
  const options = useMemo(() => {
    const vendorIds = new Set<string>();
    const screenSizes = new Set<string>();
    const touchTypes = new Set<string>();
    const formFactors = new Set<string>();
    const lifecycles = new Set<string>();

    for (const p of products) {
      vendorIds.add(p.vendor);

      const size = extractScreenSize(p);
      if (size) screenSizes.add(size);

      const touch = extractTouchType(p);
      if (touch) touchTypes.add(touch);

      const form = extractFormFactor(p);
      if (form) formFactors.add(form);

      lifecycles.add(extractLifecycle(p));
    }

    // Sort screen sizes numerically
    const sortedSizes = [...screenSizes].sort(
      (a, b) => parseFloat(a) - parseFloat(b),
    );

    return {
      vendors: [...vendorIds]
        .map((id) => allVendors.find((v) => v.id === id))
        .filter(Boolean)
        .map((v) => ({ value: v!.id, label: v!.name })),
      screenSizes: sortedSizes.map((s) => ({ value: s, label: s })),
      touchTypes: [...touchTypes].sort().map((t) => ({ value: t, label: t })),
      formFactors: [...formFactors].sort().map((f) => ({ value: f, label: f })),
      lifecycles: [...lifecycles].sort().map((l) => ({ value: l, label: l })),
    };
  }, [products, allVendors]);

  const activeCount = Object.values(filters).filter(Boolean).length;

  const set = (key: keyof FilterState, value: string | null) => {
    onFilterChange({ ...filters, [key]: value });
  };

  const clearAll = () => {
    onFilterChange({ vendor: null, screenSize: null, touchType: null, formFactor: null, lifecycle: null });
  };

  // Only show filter groups that have >1 option (otherwise they're not useful)
  const groups: { key: keyof FilterState; label: string; options: { value: string; label: string }[] }[] = [];

  if (options.vendors.length > 1) groups.push({ key: 'vendor', label: 'Vendor', options: options.vendors });
  if (options.screenSizes.length > 1) groups.push({ key: 'screenSize', label: 'Screen Size', options: options.screenSizes });
  if (options.touchTypes.length > 1) groups.push({ key: 'touchType', label: 'Touch', options: options.touchTypes });
  if (options.formFactors.length > 1) groups.push({ key: 'formFactor', label: 'Form Factor', options: options.formFactors });
  if (options.lifecycles.length > 1) groups.push({ key: 'lifecycle', label: 'Status', options: options.lifecycles });

  if (groups.length === 0) return null;

  return (
    <div className="flex items-center gap-2 flex-wrap mb-4">
      {groups.map((group) => (
        <FilterDropdown
          key={group.key}
          label={group.label}
          options={group.options}
          value={filters[group.key]}
          onChange={(v) => set(group.key, v)}
        />
      ))}

      {activeCount > 0 && (
        <button
          onClick={clearAll}
          className="inline-flex items-center gap-1 px-2.5 py-[5px] rounded-full text-[11px] font-medium transition-colors"
          style={{ color: '#5ab0ff' }}
        >
          <X size={11} />
          Clear all
        </button>
      )}
    </div>
  );
}

interface FilterDropdownProps {
  label: string;
  options: { value: string; label: string }[];
  value: string | null;
  onChange: (value: string | null) => void;
}

function FilterDropdown({ label, options, value, onChange }: FilterDropdownProps) {
  const isActive = value !== null;

  return (
    <div className="relative inline-flex">
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        className="filter-dropdown appearance-none pl-3 pr-7 py-[5px] rounded-full text-[11px] font-medium transition-all cursor-pointer focus:outline-none"
        style={{
          background: isActive
            ? 'rgba(64, 156, 255, 0.14)'
            : 'rgba(255, 255, 255, 0.06)',
          color: isActive ? '#5ab0ff' : 'var(--rover-text-secondary)',
          border: isActive
            ? '1px solid rgba(90, 176, 255, 0.35)'
            : '1px solid rgba(255, 255, 255, 0.08)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <option value="" style={{ background: '#1f1f1f', color: '#f5f5f7' }}>
          {label}
        </option>
        {options.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            style={{ background: '#1f1f1f', color: '#f5f5f7' }}
          >
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={10}
        className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: isActive ? '#5ab0ff' : 'var(--rover-text-tertiary)' }}
      />
    </div>
  );
}

/**
 * Apply filters to a product array. Used by the parent component.
 */
export function applyFilters(products: Product[], filters: FilterState): Product[] {
  return products.filter((p) => {
    if (filters.vendor && p.vendor !== filters.vendor) return false;

    if (filters.screenSize) {
      const size = extractScreenSize(p);
      if (size !== filters.screenSize) return false;
    }

    if (filters.touchType) {
      const touch = extractTouchType(p);
      if (touch !== filters.touchType) return false;
    }

    if (filters.formFactor) {
      const form = extractFormFactor(p);
      if (form !== filters.formFactor) return false;
    }

    if (filters.lifecycle) {
      const lc = extractLifecycle(p);
      if (lc !== filters.lifecycle) return false;
    }

    return true;
  });
}
