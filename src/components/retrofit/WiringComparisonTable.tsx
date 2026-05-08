import { Cable, Ruler, Layers, Plug } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import { WiringDeltaIndicator } from './WiringDeltaIndicator';
import type { BOMItem } from '../../data/retrofit';

interface WiringComparisonTableProps {
  item: BOMItem;
}

export function WiringComparisonTable({ item }: WiringComparisonTableProps) {
  if (!item.newPhysical || !item.newWiring || !item.oldWiring) return null;

  const oldP = item.oldPhysical;
  const newP = item.newPhysical;
  const oldW = item.oldWiring;
  const newW = item.newWiring;

  const widthIncreased = newP.width > oldP.width;
  const widthDelta = newP.width - oldP.width;
  const mountingDiffers = oldP.mounting !== newP.mounting;
  const terminalDiffers = oldW.terminalType !== newW.terminalType;
  const pinsDiffer = oldW.pinCount !== newW.pinCount;

  // Build side-by-side pin rows (zip by index; pad shorter side with nulls)
  const maxPins = Math.max(oldW.pinout.length, newW.pinout.length);
  const pinRows = Array.from({ length: maxPins }, (_, i) => ({
    old: oldW.pinout[i] ?? null,
    next: newW.pinout[i] ?? null,
  }));

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rover-accent/10 flex items-center justify-center">
            <Cable size={14} className="text-rover-accent" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
              Physical & Wiring Diff
            </h3>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
              Mounting, dimensions, terminals, and pinout side-by-side
            </p>
          </div>
        </div>
        {pinsDiffer && (
          <WiringDeltaIndicator
            legacyPinCount={oldW.pinCount}
            newPinCount={newW.pinCount}
            compact
          />
        )}
      </div>

      {/* Spec diff rows */}
      <div className="divide-y" style={{ borderColor: 'var(--rover-glass-border)' }}>
        {/* Mounting */}
        <DiffRow
          icon={Layers}
          label="Mounting"
          oldValue={oldP.mounting}
          newValue={newP.mounting}
          boldOnDiff={mountingDiffers}
          differs={mountingDiffers}
        />

        {/* Dimensions — highlight RED if new part is wider */}
        <DiffRow
          icon={Ruler}
          label="Dimensions (W × H × D)"
          oldValue={`${oldP.width} × ${oldP.height} × ${oldP.depth} mm`}
          newValue={`${newP.width} × ${newP.height} × ${newP.depth} mm`}
          differs={oldP.width !== newP.width || oldP.height !== newP.height || oldP.depth !== newP.depth}
          newTint={widthIncreased ? 'red' : undefined}
          badge={
            widthIncreased
              ? { label: `+${widthDelta}mm wider`, color: '#ff453a' }
              : widthDelta < 0
                ? { label: `${widthDelta}mm narrower`, color: '#30d158' }
                : undefined
          }
        />

        {/* Terminal Type — bold on diff */}
        <DiffRow
          icon={Plug}
          label="Terminal Type"
          oldValue={oldW.terminalType}
          newValue={newW.terminalType}
          boldOnDiff={terminalDiffers}
          differs={terminalDiffers}
          badge={terminalDiffers ? { label: 'Re-termination required', color: '#ffd60a' } : undefined}
        />

        {/* Pin Count — with warning indicator */}
        <DiffRow
          icon={Cable}
          label="Pin Count"
          oldValue={`${oldW.pinCount} pins`}
          newValue={`${newW.pinCount} pins`}
          boldOnDiff={pinsDiffer}
          differs={pinsDiffer}
          newTint={pinsDiffer ? 'amber' : undefined}
        />
      </div>

      {/* Pinout Map */}
      <div className="px-5 py-4" style={{ borderTop: '1px solid var(--rover-glass-border)' }}>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--rover-text-tertiary)' }}>
            Pinout Map
          </h4>
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            Side-by-side assignment
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Old column header */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[9px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded"
                style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
              >
                Current
              </span>
              <span className="text-[10px] font-mono" style={{ color: 'var(--rover-text-tertiary)' }}>
                {item.originalPartNumber}
              </span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[9px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(255, 107, 53, 0.15)', color: '#ff6b35' }}
              >
                Recommended
              </span>
              <span className="text-[10px] font-mono" style={{ color: 'var(--rover-text-tertiary)' }}>
                {item.recommendedPartNumber}
              </span>
            </div>
          </div>

          {/* Pin rows */}
          {pinRows.map((row, idx) => (
            <PinPairRow key={idx} oldPin={row.old} newPin={row.next} />
          ))}
        </div>
      </div>
    </div>
  );
}

interface DiffRowProps {
  icon: typeof Cable;
  label: string;
  oldValue: string;
  newValue: string;
  differs: boolean;
  boldOnDiff?: boolean;
  newTint?: 'red' | 'amber';
  badge?: { label: string; color: string };
}

function DiffRow({
  icon: Icon,
  label,
  oldValue,
  newValue,
  differs,
  boldOnDiff,
  newTint,
  badge,
}: DiffRowProps) {
  const newColor =
    newTint === 'red' ? '#ff453a' : newTint === 'amber' ? '#ffd60a' : 'var(--rover-text)';
  const newBg =
    newTint === 'red'
      ? 'rgba(255, 69, 58, 0.08)'
      : newTint === 'amber'
        ? 'rgba(255, 214, 10, 0.08)'
        : 'transparent';

  return (
    <div
      className="grid grid-cols-[160px_1fr_1fr] gap-3 px-5 py-3 items-center"
      style={{ borderColor: 'var(--rover-glass-border)' }}
    >
      <div className="flex items-center gap-2">
        <Icon size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
        <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
          {label}
        </span>
      </div>
      <div className="min-w-0">
        <span
          className={`text-[12px] ${boldOnDiff && differs ? 'font-semibold' : ''}`}
          style={{ color: 'var(--rover-text-secondary)' }}
        >
          {oldValue}
        </span>
      </div>
      <div className="min-w-0 flex items-center gap-2 flex-wrap">
        <span
          className={`text-[12px] px-1.5 rounded ${boldOnDiff && differs ? 'font-semibold' : ''}`}
          style={{ color: newColor, background: newBg }}
        >
          {newValue}
        </span>
        {badge && (
          <span
            className="text-[10px] font-medium px-2 py-0.5 rounded-full"
            style={{ background: `${badge.color}20`, color: badge.color }}
          >
            {badge.label}
          </span>
        )}
      </div>
    </div>
  );
}

function PinPairRow({
  oldPin,
  newPin,
}: {
  oldPin: { pin: string; label: string } | null;
  newPin: { pin: string; label: string } | null;
}) {
  const oldPresent = Boolean(oldPin);
  const newPresent = Boolean(newPin);
  const isAddedOnly = !oldPresent && newPresent;
  const isRemoved = oldPresent && !newPresent;

  return (
    <>
      <div
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
        style={{
          background: isRemoved ? 'rgba(255, 69, 58, 0.08)' : 'var(--rover-surface)',
          opacity: oldPresent ? 1 : 0.35,
        }}
      >
        {oldPin ? (
          <>
            <span
              className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0"
              style={{ background: 'var(--rover-glass)', color: 'var(--rover-text)' }}
            >
              {oldPin.pin}
            </span>
            <span className="text-[11px] truncate" style={{ color: 'var(--rover-text-secondary)' }}>
              {oldPin.label}
            </span>
          </>
        ) : (
          <span className="text-[10px] italic" style={{ color: 'var(--rover-text-tertiary)' }}>
            — (no corresponding pin)
          </span>
        )}
      </div>
      <div
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
        style={{
          background: isAddedOnly ? 'rgba(48, 209, 88, 0.08)' : 'var(--rover-surface)',
          opacity: newPresent ? 1 : 0.35,
        }}
      >
        {newPin ? (
          <>
            <span
              className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded shrink-0"
              style={{
                background: isAddedOnly ? 'rgba(48, 209, 88, 0.18)' : 'var(--rover-glass)',
                color: isAddedOnly ? '#30d158' : 'var(--rover-text)',
              }}
            >
              {newPin.pin}
            </span>
            <span className="text-[11px] truncate" style={{ color: 'var(--rover-text-secondary)' }}>
              {newPin.label}
            </span>
            {isAddedOnly && (
              <span
                className="text-[9px] font-semibold ml-auto shrink-0 px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(48, 209, 88, 0.15)', color: '#30d158' }}
              >
                NEW
              </span>
            )}
          </>
        ) : (
          <span className="text-[10px] italic" style={{ color: 'var(--rover-text-tertiary)' }}>
            — (pin removed)
          </span>
        )}
      </div>
    </>
  );
}
