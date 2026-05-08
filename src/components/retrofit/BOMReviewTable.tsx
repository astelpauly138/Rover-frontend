import { Eye, AlertCircle } from 'lucide-react';
import type { BOMItem } from '../../data/retrofit';
import { glassCardStyle } from '../../styles/glass';
import { LifecycleBadge } from './LifecycleBadge';

interface BOMReviewTableProps {
  items: BOMItem[];
  onQuickView: (item: BOMItem) => void;
  selectedId: string | null;
}

export function BOMReviewTable({ items, onQuickView, selectedId }: BOMReviewTableProps) {
  const discontinuedCount = items.filter((i) => i.lifecycle === 'discontinued').length;
  const eolCount = items.filter((i) => i.lifecycle === 'end-of-life').length;

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div>
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Migration Review
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            {items.length} parts analyzed
          </p>
        </div>
        {(discontinuedCount > 0 || eolCount > 0) && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-400/10">
            <AlertCircle size={13} className="text-red-400" />
            <span className="text-[11px] font-medium text-red-400">
              {discontinuedCount + eolCount} parts need attention
            </span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr style={{ borderBottom: '1px solid var(--rover-glass-border)' }}>
              <Th>Original Part #</Th>
              <Th>Manufacturer</Th>
              <Th>Qty</Th>
              <Th>Status</Th>
              <Th>Recommended Replacement</Th>
              <Th align="right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const isDiscontinued = item.lifecycle === 'discontinued';
              const isSelected = selectedId === item.id;
              return (
                <tr
                  key={item.id}
                  onClick={() => item.recommendedPartNumber && onQuickView(item)}
                  className={`transition-colors ${
                    item.recommendedPartNumber ? 'cursor-pointer' : 'cursor-default'
                  }`}
                  style={{
                    background: isSelected
                      ? 'rgba(255, 107, 53, 0.08)'
                      : isDiscontinued
                        ? 'rgba(255, 69, 58, 0.04)'
                        : 'transparent',
                    borderBottom: '1px solid var(--rover-glass-border)',
                  }}
                >
                  <Td>
                    <div>
                      <p className="text-[12px] font-mono" style={{ color: 'var(--rover-text)' }}>
                        {item.originalPartNumber}
                      </p>
                      <p
                        className="text-[10px] mt-0.5 truncate max-w-[200px]"
                        style={{ color: 'var(--rover-text-tertiary)' }}
                      >
                        {item.originalName}
                      </p>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-[12px]" style={{ color: 'var(--rover-text-secondary)' }}>
                      {item.manufacturer}
                    </span>
                  </Td>
                  <Td>
                    <span
                      className="text-[12px] tabular-nums"
                      style={{ color: 'var(--rover-text-secondary)' }}
                    >
                      {item.quantity}
                    </span>
                  </Td>
                  <Td>
                    <LifecycleBadge status={item.lifecycle} />
                  </Td>
                  <Td>
                    {item.recommendedPartNumber ? (
                      <div>
                        <p
                          className="text-[12px] font-mono"
                          style={{ color: 'var(--rover-text)' }}
                        >
                          {item.recommendedPartNumber}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className="text-[10px]"
                            style={{ color: 'var(--rover-text-tertiary)' }}
                          >
                            {item.recommendedManufacturer}
                          </span>
                          <span className="text-[9px]" style={{ color: 'var(--rover-text-tertiary)', opacity: 0.5 }}>·</span>
                          <span
                            className="text-[10px] font-medium"
                            style={{ color: item.confidence >= 80 ? '#30d158' : '#ffd60a' }}
                          >
                            {item.confidence}% match
                          </span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
                        No replacement needed
                      </span>
                    )}
                  </Td>
                  <Td align="right">
                    {item.recommendedPartNumber && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickView(item);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors"
                        style={{
                          background: isSelected
                            ? 'rgba(255, 107, 53, 0.15)'
                            : 'var(--rover-surface)',
                          color: isSelected ? '#ff6b35' : 'var(--rover-text-secondary)',
                        }}
                      >
                        <Eye size={11} />
                        Quick View
                      </button>
                    )}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={`px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
      style={{ color: 'var(--rover-text-tertiary)' }}
    >
      {children}
    </th>
  );
}

function Td({ children, align = 'left' }: { children: React.ReactNode; align?: 'left' | 'right' }) {
  return <td className={`px-4 py-2.5 ${align === 'right' ? 'text-right' : ''}`}>{children}</td>;
}
