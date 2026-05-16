import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Gauge, Lightbulb, ShieldCheck, AlertTriangle } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type {
  RetrofitTurn,
  RetrofitProduct,
  RetrofitSuggestedProduct,
  SpecDiffEntry,
} from '../../hooks/use-retrofit';
import { LifecycleBadge } from './LifecycleBadge';
import type { LifecycleStatus } from '../../data/retrofit';

function asLifecycleStatus(lc: string): LifecycleStatus {
  return lc === 'active' || lc === 'end-of-life' || lc === 'discontinued' ? lc : 'active';
}

interface RetrofitAnalysisProps {
  turn: RetrofitTurn;
}

export function RetrofitAnalysis({ turn }: RetrofitAnalysisProps) {
  const { query, original_product, suggested_product, spec_diff, similarity, answer } = turn;

  return (
    <div className="space-y-3">
      {/* User query bubble */}
      <div className="flex justify-end">
        <div
          className="max-w-[80%] px-4 py-2 rounded-2xl text-[13px] font-mono"
          style={{ background: 'var(--rover-accent)', color: 'white' }}
        >
          {query}
        </div>
      </div>

      {/* Readiness score (only when we have a suggested product) */}
      {suggested_product && similarity !== null && (
        <ReadinessScoreCard score={similarity} specDiff={spec_diff} />
      )}

      {/* Side-by-side comparison */}
      {original_product && (
        <ComparisonPanel
          original={original_product}
          suggested={suggested_product}
          specDiff={spec_diff}
          similarity={similarity}
        />
      )}

      {/* Engineer's note */}
      {answer && <EngineerNote content={answer} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tier classification — drives gauge color + verdict text
// ---------------------------------------------------------------------------

interface Tier {
  label: string;
  description: string;
  ring: string;
  badgeBg: string;
  badgeFg: string;
}

function tierForScore(pct: number): Tier {
  if (pct >= 90)
    return {
      label: 'Drop-in Replacement',
      description: 'Direct retrofit. No engineering changes required.',
      ring: '#30d158',
      badgeBg: 'rgba(48, 209, 88, 0.14)',
      badgeFg: '#30d158',
    };
  if (pct >= 75)
    return {
      label: 'Functional Equivalent',
      description: 'Minor spec deltas. Verify each difference before committing.',
      ring: '#ffd60a',
      badgeBg: 'rgba(255, 214, 10, 0.14)',
      badgeFg: '#ffd60a',
    };
  if (pct >= 60)
    return {
      label: 'Requires Verification',
      description: 'Requires rewiring or minor mechanical adjustments. Plan a service window.',
      ring: '#ff9f0a',
      badgeBg: 'rgba(255, 159, 10, 0.14)',
      badgeFg: '#ff9f0a',
    };
  return {
    label: 'Major Changes Required',
    description: 'Significant re-engineering needed. Review every spec carefully.',
    ring: '#ff453a',
    badgeBg: 'rgba(255, 69, 58, 0.12)',
    badgeFg: '#ff453a',
  };
}

// ---------------------------------------------------------------------------
// Readiness Score card
// ---------------------------------------------------------------------------

function ReadinessScoreCard({
  score,
  specDiff,
}: {
  score: number;
  specDiff: SpecDiffEntry[];
}) {
  const pct = Math.round(score * 100);
  const tier = tierForScore(pct);

  const counts = {
    same: specDiff.filter((s) => s.status === 'same').length,
    different: specDiff.filter((s) => s.status === 'different').length,
    missing: specDiff.filter((s) => s.status === 'missing').length,
    new: specDiff.filter((s) => s.status === 'new').length,
  };
  const total = specDiff.length;

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      {/* Header */}
      <div
        className="px-5 py-3 flex items-center gap-2.5"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="w-7 h-7 rounded-lg bg-rover-accent/10 flex items-center justify-center">
          <Gauge size={14} className="text-rover-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Retrofit Readiness Score
          </h3>
          <p className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            Composite spec similarity · {total} comparison points
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-5 flex items-center gap-6 flex-wrap">
        <CircularGauge value={pct} color={tier.ring} />

        <div className="flex-1 min-w-[220px] space-y-3">
          <p
            className="text-[13px] leading-relaxed"
            style={{ color: 'var(--rover-text-secondary)' }}
          >
            {tier.description}
          </p>

          {total > 0 && (
            <div className="space-y-1.5">
              <BreakdownRow
                label="Matching"
                count={counts.same}
                total={total}
                color="#30d158"
              />
              <BreakdownRow
                label="Differing"
                count={counts.different}
                total={total}
                color="#ff9f0a"
              />
              <BreakdownRow
                label="Missing"
                count={counts.missing}
                total={total}
                color="#ff453a"
              />
              <BreakdownRow
                label="New"
                count={counts.new}
                total={total}
                color="#5ab0ff"
              />
            </div>
          )}

          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full"
            style={{ background: tier.badgeBg, color: tier.badgeFg }}
          >
            <AlertTriangle size={11} />
            {tier.label}
          </span>
        </div>
      </div>
    </div>
  );
}

function CircularGauge({ value, color }: { value: number; color: string }) {
  const size = 120;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - value / 100);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="var(--rover-glass-border)"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            transition: 'stroke-dashoffset 0.5s ease-out',
            filter: `drop-shadow(0 0 6px ${color}40)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-[28px] font-bold leading-none tabular-nums"
          style={{ color }}
        >
          {value}
        </span>
        <span className="text-[10px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
          / 100
        </span>
      </div>
    </div>
  );
}

function BreakdownRow({
  label,
  count,
  total,
  color,
}: {
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const pct = total === 0 ? 0 : (count / total) * 100;
  return (
    <div className="flex items-center gap-3 text-[11px]">
      <span
        className="w-16 shrink-0 font-medium uppercase tracking-wider text-[10px]"
        style={{ color: 'var(--rover-text-tertiary)' }}
      >
        {label}
      </span>
      <div
        className="flex-1 h-1.5 rounded-full overflow-hidden"
        style={{ background: 'var(--rover-glass-border)' }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            background: color,
            transition: 'width 0.4s ease-out',
          }}
        />
      </div>
      <span
        className="w-10 shrink-0 text-right tabular-nums font-medium text-[11px]"
        style={{ color: 'var(--rover-text)' }}
      >
        {count}/{total}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Comparison panel — header + unified two-column grid for product cards + specs
// ---------------------------------------------------------------------------

function ComparisonPanel({
  original,
  suggested,
  specDiff,
  similarity,
}: {
  original: RetrofitProduct;
  suggested: RetrofitSuggestedProduct | null;
  specDiff: SpecDiffEntry[];
  similarity: number | null;
}) {
  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-4 flex items-start justify-between gap-3"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div>
          <h3 className="text-[14px] font-semibold" style={{ color: 'var(--rover-text)' }}>
            Physical Comparison
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            Original part vs recommended replacement
          </p>
        </div>
        {similarity !== null && <SimilarityPill similarity={similarity} />}
      </div>

      {/* Product header strip */}
      <div className="grid grid-cols-1 md:grid-cols-2">
        <ProductHeaderCell product={original} label="CURRENT" />
        {suggested ? (
          <ProductHeaderCell
            product={suggested}
            label="RECOMMENDED"
            highlight
            withLeftBorder
          />
        ) : (
          <div
            className="px-5 py-4 flex items-center text-[12px] md:border-l"
            style={{
              borderColor: 'var(--rover-glass-border)',
              color: 'var(--rover-text-tertiary)',
            }}
          >
            No suitable replacement found in the catalog.
          </div>
        )}
      </div>

      {/* Specs — one row per spec, divider between rows, vertical divider between sides */}
      {specDiff.length > 0 && (
        <div className="border-t" style={{ borderColor: 'var(--rover-glass-border)' }}>
          {specDiff.map((row, i) => (
            <div
              key={row.key}
              className="grid grid-cols-1 md:grid-cols-2"
              style={
                i > 0 ? { borderTop: '1px solid var(--rover-glass-border)' } : undefined
              }
            >
              <SpecCell row={row} side="original" />
              <SpecCell row={row} side="alternative" withLeftBorder />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductHeaderCell({
  product,
  label,
  highlight,
  withLeftBorder,
}: {
  product: RetrofitProduct;
  label: string;
  highlight?: boolean;
  withLeftBorder?: boolean;
}) {
  return (
    <div
      className={`px-5 py-4 ${withLeftBorder ? 'md:border-l' : ''}`}
      style={{ borderColor: 'var(--rover-glass-border)' }}
    >
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <span
          className="text-[10px] font-semibold uppercase tracking-widest px-2 py-[2px] rounded-full"
          style={{
            background: highlight ? 'rgba(255, 107, 53, 0.16)' : 'var(--rover-surface)',
            color: highlight ? 'var(--rover-accent)' : 'var(--rover-text-secondary)',
            border: `1px solid ${
              highlight ? 'rgba(255, 107, 53, 0.4)' : 'var(--rover-glass-border)'
            }`,
          }}
        >
          {label}
        </span>
        <LifecycleBadge status={asLifecycleStatus(product.lifecycle)} />
      </div>

      <span
        className="text-[13px] font-mono font-semibold block"
        style={{ color: 'var(--rover-text)' }}
      >
        {product.manufacturer_part_number}
      </span>
      <p
        className="text-[12px] leading-snug mt-0.5"
        style={{ color: 'var(--rover-text-secondary)' }}
      >
        {product.name}
      </p>
      {product.series && (
        <p
          className="text-[11px] mt-0.5"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          {product.series}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Spec cell + per-row similarity badge (replaces MATCH/DIFFERS/etc.)
// ---------------------------------------------------------------------------

function SpecCell({
  row,
  side,
  withLeftBorder,
}: {
  row: SpecDiffEntry;
  side: 'original' | 'alternative';
  withLeftBorder?: boolean;
}) {
  const value = side === 'original' ? row.original : row.alternative;
  const dim =
    (side === 'original' && row.status === 'new') ||
    (side === 'alternative' && row.status === 'missing');

  return (
    <div
      className={`px-5 py-3 flex items-start gap-2 ${withLeftBorder ? 'md:border-l' : ''}`}
      style={{ borderColor: 'var(--rover-glass-border)' }}
    >
      <div className="flex-1 min-w-0">
        <p
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          {row.key}
        </p>
        <p
          className="text-[12px] mt-0.5 break-words"
          style={{
            color: dim ? 'var(--rover-text-tertiary)' : 'var(--rover-text)',
            fontStyle: dim ? 'italic' : 'normal',
          }}
        >
          {value ?? '—'}
        </p>
      </div>
      {side === 'alternative' && <SimilarityBadge row={row} />}
    </div>
  );
}

/**
 * Per-spec badge. Shows the LLM similarity percentage for same/different/
 * missing rows. For `new` rows (the original lacks this spec entirely) we
 * show a "NEW" label instead — a 0% number would be misleading since the
 * row isn't a poor match, it's just additive.
 */
function SimilarityBadge({ row }: { row: SpecDiffEntry }) {
  // 1) A numeric delta is the most useful thing to show — prefer it.
  if (row.difference) {
    const colors =
      row.status === 'missing'
        ? { bg: 'rgba(255, 69, 58, 0.12)', fg: '#ff453a' }
        : { bg: 'rgba(255, 159, 10, 0.14)', fg: '#ff9f0a' };
    return (
      <span
        className="text-[10px] font-bold tabular-nums px-2 py-[2px] rounded-full shrink-0 mt-0.5"
        style={{ background: colors.bg, color: colors.fg }}
      >
        {row.difference}
      </span>
    );
  }
  // 2) Categorical rows without a numeric delta.
  if (row.status === 'new') {
    return (
      <span
        className="text-[10px] font-bold uppercase tracking-wider px-2 py-[2px] rounded-full shrink-0 mt-0.5"
        style={{ background: 'rgba(64, 156, 255, 0.14)', color: '#5ab0ff' }}
      >
        NEW
      </span>
    );
  }
  if (row.status === 'missing') {
    return (
      <span
        className="text-[10px] font-bold uppercase tracking-wider px-2 py-[2px] rounded-full shrink-0 mt-0.5"
        style={{ background: 'rgba(255, 69, 58, 0.12)', color: '#ff453a' }}
      >
        MISSING
      </span>
    );
  }
  // 3) Fall back to similarity percentage.
  const pct = Math.round(row.llm_similarity * 100);
  const colors =
    pct === 100
      ? { bg: 'rgba(48, 209, 88, 0.14)', fg: '#30d158' }
      : pct >= 70
        ? { bg: 'rgba(255, 214, 10, 0.14)', fg: '#ffd60a' }
        : pct > 0
          ? { bg: 'rgba(255, 159, 10, 0.14)', fg: '#ff9f0a' }
          : { bg: 'rgba(255, 69, 58, 0.12)', fg: '#ff453a' };
  return (
    <span
      className="text-[10px] font-bold tabular-nums px-2 py-[2px] rounded-full shrink-0 mt-0.5"
      style={{ background: colors.bg, color: colors.fg }}
    >
      {pct}%
    </span>
  );
}

function SimilarityPill({ similarity }: { similarity: number }) {
  const pct = Math.round(similarity * 100);
  const colors =
    pct >= 80
      ? { bg: 'rgba(48, 209, 88, 0.14)', fg: '#30d158' }
      : pct >= 50
        ? { bg: 'rgba(255, 159, 10, 0.14)', fg: '#ff9f0a' }
        : { bg: 'rgba(255, 69, 58, 0.12)', fg: '#ff453a' };
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold tabular-nums px-3 py-1 rounded-full shrink-0"
      style={{ background: colors.bg, color: colors.fg }}
    >
      <ShieldCheck size={12} />
      {pct}% match confidence
    </span>
  );
}

// ---------------------------------------------------------------------------
// Engineer's note — markdown answer
// ---------------------------------------------------------------------------

function EngineerNote({ content }: { content: string }) {
  return (
    <div className="rounded-2xl px-5 py-4" style={glassCardStyle}>
      <div className="flex items-center gap-2 mb-2">
        <Lightbulb size={13} className="text-rover-accent" />
        <span
          className="text-[10px] font-semibold uppercase tracking-widest"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          Engineer's note
        </span>
      </div>
      <div
        className="text-[13px] leading-relaxed chat-md"
        style={{ color: 'var(--rover-text)' }}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
            ul: ({ children }) => (
              <ul className="list-disc pl-5 my-1.5 space-y-0.5">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal pl-5 my-1.5 space-y-0.5">{children}</ol>
            ),
            li: ({ children }) => <li className="leading-snug">{children}</li>,
            strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
            em: ({ children }) => <em className="italic">{children}</em>,
            code: ({ children }) => (
              <code
                className="px-1 py-0.5 rounded text-[12px] font-mono"
                style={{ background: 'var(--rover-glass)' }}
              >
                {children}
              </code>
            ),
            h1: ({ children }) => (
              <h3 className="text-[13px] font-semibold mt-2 mb-1">{children}</h3>
            ),
            h2: ({ children }) => (
              <h3 className="text-[13px] font-semibold mt-2 mb-1">{children}</h3>
            ),
            h3: ({ children }) => (
              <h4 className="text-[12px] font-semibold mt-2 mb-1">{children}</h4>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
}
