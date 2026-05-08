import { Link } from 'react-router-dom';
import { ChevronRight, Building2 } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { Vendor } from '../../types';

interface VendorCardProps {
  vendor: Vendor;
  productCount: number;
  categories: string[];
}

export function VendorCard({ vendor, productCount, categories }: VendorCardProps) {
  return (
    <Link
      to={`/inventory/vendor/${vendor.id}`}
      className="group block rounded-2xl transition-all duration-200 px-5 py-4"
      style={glassCardStyle}
    >
      <div className="flex items-start gap-3.5">
        <div
          className="w-[52px] h-[52px] rounded-xl flex items-center justify-center shrink-0 mt-0.5 overflow-hidden"
          style={{ background: 'var(--rover-surface)' }}
        >
          {vendor.logo ? (
            <img
              src={vendor.logo}
              alt={`${vendor.name} logo`}
              className="w-[52px] h-[52px] object-contain"
            />
          ) : (
            <Building2 size={18} style={{ color: 'var(--rover-text-tertiary)' }} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-medium" style={{ color: 'var(--rover-text)' }}>{vendor.name}</h3>
            <div className="flex items-center gap-2 shrink-0 ml-3">
              <span className="text-[12px] tabular-nums" style={{ color: 'var(--rover-text-tertiary)' }}>{productCount}</span>
              <ChevronRight size={14} style={{ color: 'var(--rover-text-tertiary)' }} />
            </div>
          </div>
          <p className="text-[12px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>{vendor.description}</p>
          <div className="flex items-center gap-1.5 flex-wrap mt-2.5">
            {categories.map((cat) => (
              <span
                key={cat}
                className="px-2 py-[2px] rounded-full text-[10px]"
                style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
              >
                {cat}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
