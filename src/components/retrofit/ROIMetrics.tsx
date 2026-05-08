import { Zap, Activity, DollarSign, Clock } from 'lucide-react';
import type { ROIMetrics as ROIMetricsType } from '../../data/retrofit';
import { glassCardStyle } from '../../styles/glass';
import { useCurrency } from '../../context/CurrencyContext';

interface ROIMetricsProps {
  roi: ROIMetricsType;
  quantity: number;
}

export function ROIMetrics({ roi, quantity }: ROIMetricsProps) {
  const { formatAmount, currency, symbol } = useCurrency();
  const totalAnnualSavings = roi.annualSavings * quantity;

  return (
    <div className="rounded-2xl overflow-hidden" style={glassCardStyle}>
      <div
        className="px-5 py-3"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <h3 className="text-[13px] font-semibold" style={{ color: 'var(--rover-text)' }}>
          ROI Metrics
        </h3>
        <p className="text-[11px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
          Projected gains from migration
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
        <MetricCell
          icon={Zap}
          iconColor="#30d158"
          iconBg="rgba(48, 209, 88, 0.1)"
          label="Energy Efficiency Gain"
          value={`${roi.energyEfficiencyGain}%`}
          subtext="Lower consumption"
          progress={roi.energyEfficiencyGain}
          progressMax={30}
          progressColor="#30d158"
        />
        <MetricCell
          icon={Activity}
          iconColor="#ff6b35"
          iconBg="rgba(255, 107, 53, 0.12)"
          label="MTBF Improvement"
          value={`+${roi.mtbfImprovement}%`}
          subtext={`${(roi.mtbfHours / 1000).toFixed(0)}k hours mean time`}
          progress={roi.mtbfImprovement}
          progressMax={50}
          progressColor="#ff6b35"
          borderLeft
        />
        <MetricCell
          icon={DollarSign}
          iconColor="#30d158"
          iconBg="rgba(48, 209, 88, 0.1)"
          label="Annual Savings"
          value={`${currency === 'AED' ? '' : symbol}${formatAmount(totalAnnualSavings, 'USD')} ${currency}`}
          subtext={`${currency === 'AED' ? '' : symbol}${formatAmount(roi.annualSavings, 'USD')} × ${quantity} units`}
          borderTop
        />
        <MetricCell
          icon={Clock}
          iconColor="#ffd60a"
          iconBg="rgba(255, 214, 10, 0.1)"
          label="Payback Period"
          value={`${roi.paybackMonths} mo`}
          subtext={roi.paybackMonths <= 12 ? 'Excellent ROI' : roi.paybackMonths <= 24 ? 'Good ROI' : 'Long payback'}
          borderTop
          borderLeft
        />
      </div>
    </div>
  );
}

interface MetricCellProps {
  icon: typeof Zap;
  iconColor: string;
  iconBg: string;
  label: string;
  value: string;
  subtext: string;
  progress?: number;
  progressMax?: number;
  progressColor?: string;
  borderLeft?: boolean;
  borderTop?: boolean;
}

function MetricCell({
  icon: Icon,
  iconColor,
  iconBg,
  label,
  value,
  subtext,
  progress,
  progressMax = 100,
  progressColor,
  borderLeft,
  borderTop,
}: MetricCellProps) {
  const percent = progress !== undefined ? Math.min(100, (progress / progressMax) * 100) : 0;

  return (
    <div
      className="px-5 py-4"
      style={{
        borderLeft: borderLeft ? '1px solid var(--rover-glass-border)' : undefined,
        borderTop: borderTop ? '1px solid var(--rover-glass-border)' : undefined,
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: iconBg }}
        >
          <Icon size={14} style={{ color: iconColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            {label}
          </p>
          <p
            className="text-[18px] font-semibold tracking-tight mt-0.5"
            style={{ color: 'var(--rover-text)' }}
          >
            {value}
          </p>
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            {subtext}
          </p>

          {progress !== undefined && (
            <div
              className="mt-2 h-1 rounded-full overflow-hidden"
              style={{ background: 'var(--rover-surface)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${percent}%`, background: progressColor }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
