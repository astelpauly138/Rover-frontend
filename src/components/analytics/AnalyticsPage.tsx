import { useMemo, useState } from 'react';
import {
  Activity,
  MessageCircle,
  Zap,
  Calendar,
  FolderKanban,
  TrendingUp,
  Crown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChatUsage } from '../../hooks/queries/use-chat-usage';
import {
  useAnalyticsSummary,
  type UsageDailyPoint,
} from '../../hooks/queries/use-analytics-summary';
import { useProjects, useProject } from '../../hooks/queries/use-projects';
import { glassCardStyle } from '../../styles/glass';

type RangeKey = '7d' | '30d' | '90d';

const RANGE_DAYS: Record<RangeKey, number> = { '7d': 7, '30d': 30, '90d': 90 };
const RANGE_LABEL: Record<RangeKey, string> = { '7d': '7 days', '30d': '30 days', '90d': '90 days' };

interface ProjectDocument {
  id: string;
  projectId: string;
  documentType: string;
  title: string;
  status: string;
  generatedAt: string;
  createdAt: string;
  content?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheCreationInputTokens?: number;
  cacheReadInputTokens?: number;
  totalTokens?: number;
  model?: string;
}

/** Rough estimate when totalTokens isn't saved on the document. ~4 chars per token. */
function estimateTokens(content: string | undefined): number {
  if (!content) return 0;
  return Math.ceil(content.length / 4);
}

function docTokens(d: ProjectDocument): number {
  if (typeof d.totalTokens === 'number' && d.totalTokens > 0) return d.totalTokens;
  return estimateTokens(d.content);
}

function isMeasured(d: ProjectDocument): boolean {
  return typeof d.totalTokens === 'number' && d.totalTokens > 0;
}

// (Previously read from localStorage; now fetched from Supabase via the
// useProjects() React Query hook inside the page component below.)

export function AnalyticsPage() {
  const { profile, user } = useAuth();
  const [range, setRange] = useState<RangeKey>('30d');

  // Live "Today" quota — keep using the existing hook (same one the chat UI
  // uses, so React Query dedupes).
  const usage = useChatUsage();

  // Aggregated analytics for the selected window — single backend call.
  const summary = useAnalyticsSummary(RANGE_DAYS[range]);

  // Project Studio breakdown (per-doc-type bars) still comes from the project
  // documents themselves, since per-doc-type token counts aren't aggregated
  // in the `usage` table. We sample the 3 most recent projects.
  const { data: projects = [] } = useProjects();
  const firstProject = useProject(projects[0]?.id ?? null);
  const secondProject = useProject(projects[1]?.id ?? null);
  const thirdProject = useProject(projects[2]?.id ?? null);
  const projectDocs: ProjectDocument[] = useMemo(() => {
    const all: ProjectDocument[] = [];
    for (const r of [firstProject.data, secondProject.data, thirdProject.data]) {
      if (r?.documents) all.push(...r.documents as ProjectDocument[]);
    }
    return all;
  }, [firstProject.data, secondProject.data, thirdProject.data]);

  const docsInRange = useMemo(() => {
    const since = new Date();
    since.setDate(since.getDate() - (RANGE_DAYS[range] - 1));
    return projectDocs.filter((d) => {
      const t = new Date(d.generatedAt ?? d.createdAt ?? 0).getTime();
      return t >= since.getTime();
    });
  }, [projectDocs, range]);

  // ── Stats derived from the unified summary ─────────────────────────────
  const askRover     = summary.data?.totals.ask_rover;
  const projectStudio = summary.data?.totals.project_studio;
  const dailySeries: UsageDailyPoint[] = summary.data?.daily ?? [];

  const totalAcrossFeatures =
    (askRover?.tokens ?? 0) + (projectStudio?.tokens ?? 0);
  const totalMessages = askRover?.messages ?? 0;
  const activeDays = summary.data?.active_days ?? 0;
  const dailyAvg = activeDays > 0 ? Math.round(totalAcrossFeatures / activeDays) : 0;

  const planLabel =
    profile?.role === 'admin' ? 'Admin' : profile?.plan === 'premium' ? 'Premium' : 'Free';
  const planColor =
    profile?.role === 'admin'
      ? '#30d158'
      : profile?.plan === 'premium'
        ? '#ff6b35'
        : '#5ab0ff';

  const usagePct = usage.unlimited
    ? 0
    : usage.limit > 0
      ? Math.min(100, Math.round((usage.used / usage.limit) * 100))
      : 0;

  return (
    <div className="px-6 py-5 max-w-6xl mx-auto pb-12">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight" style={{ color: 'var(--rover-text)' }}>
            Analytics
          </h1>
          <p className="text-[12px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
            Your usage and token consumption across Rover IQ
          </p>
        </div>
        <RangePicker value={range} onChange={setRange} />
      </div>

      {/* Plan + today summary */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr] gap-3 mb-3">
        <div className="rounded-xl px-5 py-4" style={glassCardStyle}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Crown size={13} style={{ color: planColor }} />
              <span
                className="text-[10px] font-semibold uppercase tracking-widest"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                Plan
              </span>
            </div>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: `${planColor}22`, color: planColor }}
            >
              {planLabel}
            </span>
          </div>
          <p className="text-[13px]" style={{ color: 'var(--rover-text-secondary)' }}>
            {profile?.full_name || user?.email || 'User'}
          </p>
          <p className="text-[11px] mt-1" style={{ color: 'var(--rover-text-tertiary)' }}>
            {usage.unlimited
              ? 'Unlimited Rover tokens'
              : `${usage.limit.toLocaleString()} tokens / day`}
          </p>
        </div>

        <div className="rounded-xl px-5 py-4" style={glassCardStyle}>
          <div className="flex items-center gap-2 mb-3">
            <Zap size={13} className="text-rover-accent" />
            <span
              className="text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Today
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[22px] font-semibold tabular-nums" style={{ color: 'var(--rover-text)' }}>
              {usage.used.toLocaleString()}
            </span>
            <span className="text-[11px]" style={{ color: 'var(--rover-text-tertiary)' }}>
              {usage.unlimited ? 'tokens' : `/ ${usage.limit.toLocaleString()} tokens`}
            </span>
          </div>
          {!usage.unlimited && (
            <div
              className="mt-2 h-1 rounded-full overflow-hidden"
              style={{ background: 'var(--rover-surface)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${usagePct}%`,
                  background: 'linear-gradient(90deg, #ff6b35, #ff8555)',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        <StatCard
          icon={MessageCircle}
          label="Messages"
          value={totalMessages}
          sublabel={`in ${RANGE_LABEL[range]}`}
        />
        <StatCard
          icon={Zap}
          label="Total tokens"
          value={totalAcrossFeatures}
          sublabel="all features combined"
        />
        <StatCard
          icon={Calendar}
          label="Active days"
          value={activeDays}
          sublabel={`of ${RANGE_DAYS[range]} days`}
        />
        <StatCard
          icon={TrendingUp}
          label="Daily avg"
          value={dailyAvg}
          sublabel="tokens / active day"
        />
      </div>

      {/* Tokens by feature */}
      <div className="rounded-xl px-5 py-4 mb-3" style={glassCardStyle}>
        <div className="flex items-center gap-2 mb-3">
          <Zap size={13} style={{ color: 'var(--rover-text-tertiary)' }} />
          <h2
            className="text-[11px] font-semibold uppercase tracking-widest"
            style={{ color: 'var(--rover-text-tertiary)' }}
          >
            Tokens by feature
          </h2>
        </div>
        <FeatureTokenSplit
          chatbot={askRover?.tokens ?? 0}
          chatbotPrompt={askRover?.prompt ?? 0}
          chatbotCompletion={askRover?.completion ?? 0}
          projectStudio={projectStudio?.tokens ?? 0}
          projectStudioInput={projectStudio?.prompt ?? 0}
          projectStudioOutput={projectStudio?.completion ?? 0}
        />
      </div>

      {/* Daily token usage chart — two lines (Ask Rover + Project Studio) */}
      <div className="rounded-xl px-5 py-4 mb-3" style={glassCardStyle}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity size={13} style={{ color: 'var(--rover-text-tertiary)' }} />
            <h2
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Daily tokens
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            <LegendDot color="#ff6b35" label="Ask Rover" />
            <LegendDot color="#a855f7" label="Project Studio" />
          </div>
        </div>
        <UsageLineChart data={dailySeries} loading={summary.isLoading} />
      </div>

      {/* Project Studio activity */}
      <div className="rounded-xl px-5 py-4" style={glassCardStyle}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FolderKanban size={13} className="text-rover-accent" />
            <h2
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Project Studio
            </h2>
          </div>
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
            {RANGE_LABEL[range]}
          </span>
        </div>

        {docsInRange.length === 0 ? (
          <p className="text-[11px] py-3" style={{ color: 'var(--rover-text-tertiary)' }}>
            No documents generated in this period.
          </p>
        ) : (
          <ProjectStudioBreakdown docs={docsInRange} />
        )}
      </div>
    </div>
  );
}

function RangePicker({
  value,
  onChange,
}: {
  value: RangeKey;
  onChange: (r: RangeKey) => void;
}) {
  const ranges: RangeKey[] = ['7d', '30d', '90d'];
  return (
    <div
      className="inline-flex p-1 rounded-full"
      style={{ background: 'var(--rover-surface)', border: '1px solid var(--rover-glass-border)' }}
    >
      {ranges.map((r) => {
        const active = r === value;
        return (
          <button
            key={r}
            onClick={() => onChange(r)}
            className="px-3 py-1 rounded-full text-[11px] font-semibold transition-all"
            style={{
              background: active ? '#ff6b35' : 'transparent',
              color: active ? '#fff' : 'var(--rover-text-secondary)',
            }}
          >
            {RANGE_LABEL[r]}
          </button>
        );
      })}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sublabel,
}: {
  icon: typeof Activity;
  label: string;
  value: number;
  sublabel?: string;
}) {
  return (
    <div className="rounded-xl px-4 py-3" style={glassCardStyle}>
      <div className="flex items-center gap-2 mb-2">
        <Icon size={12} style={{ color: 'var(--rover-text-tertiary)' }} />
        <span
          className="text-[9px] font-semibold uppercase tracking-widest"
          style={{ color: 'var(--rover-text-tertiary)' }}
        >
          {label}
        </span>
      </div>
      <p className="text-[20px] font-semibold tabular-nums leading-tight" style={{ color: 'var(--rover-text)' }}>
        {value.toLocaleString()}
      </p>
      {sublabel && (
        <p className="text-[10px] mt-1 truncate" style={{ color: 'var(--rover-text-tertiary)' }}>
          {sublabel}
        </p>
      )}
    </div>
  );
}

function FeatureTokenSplit({
  chatbot,
  chatbotPrompt,
  chatbotCompletion,
  projectStudio,
  projectStudioInput,
  projectStudioOutput,
}: {
  chatbot: number;
  chatbotPrompt: number;
  chatbotCompletion: number;
  projectStudio: number;
  projectStudioInput: number;
  projectStudioOutput: number;
}) {
  const total = chatbot + projectStudio;
  const chatPct = total > 0 ? (chatbot / total) * 100 : 0;
  const psPct = total > 0 ? (projectStudio / total) * 100 : 0;

  // Both feature totals now come from the unified `usage` table — values
  // are measured (reported by the LLM provider), not estimated.
  return (
    <div className="space-y-3">
      <div
        className="h-2 rounded-full overflow-hidden flex"
        style={{ background: 'var(--rover-surface)' }}
      >
        <div
          className="h-full"
          style={{ width: `${chatPct}%`, background: '#ff6b35' }}
        />
        <div
          className="h-full"
          style={{ width: `${psPct}%`, background: '#a855f7' }}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FeatureRow
          color="#ff6b35"
          label="Ask Rover (chatbot)"
          tokens={chatbot}
          pct={chatPct}
          sublabel={`${chatbotPrompt.toLocaleString()} in · ${chatbotCompletion.toLocaleString()} out`}
        />
        <FeatureRow
          color="#a855f7"
          label="Project Studio (documents)"
          tokens={projectStudio}
          pct={psPct}
          sublabel={`${projectStudioInput.toLocaleString()} in · ${projectStudioOutput.toLocaleString()} out`}
        />
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block w-2 h-2 rounded-full"
        style={{ background: color }}
      />
      <span>{label}</span>
    </span>
  );
}

function FeatureRow({
  color,
  label,
  tokens,
  pct,
  sublabel,
}: {
  color: string;
  label: string;
  tokens: number;
  pct: number;
  sublabel?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        className="inline-block w-2.5 h-2.5 rounded-sm mt-1 shrink-0"
        style={{ background: color }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[12px] font-medium truncate" style={{ color: 'var(--rover-text)' }}>
            {label}
          </span>
          <span className="text-[10px] tabular-nums shrink-0" style={{ color: 'var(--rover-text-tertiary)' }}>
            {pct.toFixed(0)}%
          </span>
        </div>
        <p className="text-[14px] font-semibold tabular-nums mt-0.5" style={{ color: 'var(--rover-text)' }}>
          {tokens.toLocaleString()} <span className="text-[10px] font-normal" style={{ color: 'var(--rover-text-tertiary)' }}>tokens</span>
        </p>
        {sublabel && (
          <p className="text-[10px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
            {sublabel}
          </p>
        )}
      </div>
    </div>
  );
}

function UsageLineChart({
  data,
  loading,
}: {
  data: UsageDailyPoint[];
  loading: boolean;
}) {
  const WIDTH = 800;
  const HEIGHT = 180;
  const PAD = { top: 8, right: 8, bottom: 22, left: 8 };
  const innerW = WIDTH - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  if (loading) {
    return (
      <div
        className="h-[180px] w-full rounded-md animate-pulse"
        style={{ background: 'var(--rover-surface)' }}
      />
    );
  }

  if (data.length === 0) {
    return (
      <p className="text-[11px] py-8 text-center" style={{ color: 'var(--rover-text-tertiary)' }}>
        No usage data in this period.
      </p>
    );
  }

  // Shared Y-scale across both series so they're visually comparable.
  const max = Math.max(
    1,
    ...data.map((d) => Math.max(d.ask_rover, d.project_studio)),
  );
  const xFor = (i: number) =>
    data.length === 1
      ? PAD.left + innerW / 2
      : PAD.left + (i / (data.length - 1)) * innerW;
  const yFor = (v: number) => PAD.top + innerH - (v / max) * innerH;

  const pathFor = (key: 'ask_rover' | 'project_studio') =>
    data
      .map(
        (d, i) =>
          `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(2)} ${yFor(d[key]).toFixed(2)}`,
      )
      .join(' ');
  const areaFor = (linePath: string) =>
    `${linePath} L ${xFor(data.length - 1).toFixed(2)} ${(PAD.top + innerH).toFixed(2)} L ${xFor(0).toFixed(2)} ${(PAD.top + innerH).toFixed(2)} Z`;

  const arLine = pathFor('ask_rover');
  const psLine = pathFor('project_studio');

  // Tick labels (X-axis)
  const tickIndices = data.length <= 7
    ? data.map((_, i) => i)
    : [0, Math.round(data.length / 3), Math.round((data.length * 2) / 3), data.length - 1];

  // Horizontal gridlines (25 / 50 / 75 %).
  const gridLines = [0.25, 0.5, 0.75].map((frac) => PAD.top + innerH * (1 - frac));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="w-full"
        style={{ height: HEIGHT }}
      >
        <defs>
          <linearGradient id="askRoverArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff6b35" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ff6b35" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="projectStudioArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Gridlines */}
        {gridLines.map((y, i) => (
          <line
            key={i}
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={y}
            y2={y}
            stroke="var(--rover-glass-border)"
            strokeWidth={1}
            strokeDasharray="2 4"
            opacity={0.5}
          />
        ))}

        {/* Areas */}
        <path d={areaFor(psLine)} fill="url(#projectStudioArea)" />
        <path d={areaFor(arLine)} fill="url(#askRoverArea)" />

        {/* Lines */}
        <path d={psLine} fill="none" stroke="#a855f7" strokeWidth={2}
              strokeLinejoin="round" strokeLinecap="round" />
        <path d={arLine} fill="none" stroke="#ff6b35" strokeWidth={2}
              strokeLinejoin="round" strokeLinecap="round" />

        {/* Data points + hover tooltips (via SVG <title>) */}
        {data.map((d, i) => (
          <g key={d.date}>
            <circle
              cx={xFor(i)} cy={yFor(d.project_studio)}
              r={d.project_studio > 0 ? 2.5 : 0} fill="#a855f7"
            />
            <circle
              cx={xFor(i)} cy={yFor(d.ask_rover)}
              r={d.ask_rover > 0 ? 2.5 : 0} fill="#ff6b35"
            />
            <title>
              {`${formatTick(d.date)} — Ask Rover ${d.ask_rover.toLocaleString()}, Project Studio ${d.project_studio.toLocaleString()}`}
            </title>
          </g>
        ))}

        {/* X-axis tick labels */}
        {data.map((d, i) =>
          tickIndices.includes(i) ? (
            <text
              key={`tick-${d.date}`}
              x={xFor(i)}
              y={HEIGHT - 6}
              textAnchor="middle"
              fontSize="9"
              fill="var(--rover-text-tertiary)"
            >
              {formatTick(d.date)}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  );
}

function formatTick(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function ProjectStudioBreakdown({ docs }: { docs: ProjectDocument[] }) {
  const grouped = useMemo(() => {
    const map = new Map<string, { count: number; tokens: number; measuredCount: number }>();
    for (const d of docs) {
      const t = d.documentType;
      const tokens = docTokens(d);
      const measured = isMeasured(d) ? 1 : 0;
      const existing = map.get(t);
      if (existing) {
        existing.count += 1;
        existing.tokens += tokens;
        existing.measuredCount += measured;
      } else {
        map.set(t, { count: 1, tokens, measuredCount: measured });
      }
    }
    return Array.from(map.entries())
      .map(([type, v]) => ({
        type,
        count: v.count,
        tokens: v.tokens,
        allMeasured: v.measuredCount === v.count,
        anyEstimated: v.measuredCount < v.count,
      }))
      .sort((a, b) => b.tokens - a.tokens);
  }, [docs]);

  const totalDocs = docs.length;
  const totalTokens = grouped.reduce((s, g) => s + g.tokens, 0);
  const maxTokens = Math.max(1, ...grouped.map((g) => g.tokens));

  return (
    <div>
      <div className="flex items-baseline gap-4 mb-3 flex-wrap">
        <p
          className="text-[20px] font-semibold tabular-nums leading-none"
          style={{ color: 'var(--rover-text)' }}
        >
          {totalDocs.toLocaleString()}
          <span className="text-[12px] ml-2 font-normal" style={{ color: 'var(--rover-text-tertiary)' }}>
            documents
          </span>
        </p>
        <p
          className="text-[20px] font-semibold tabular-nums leading-none"
          style={{ color: 'var(--rover-text)' }}
        >
          {totalTokens.toLocaleString()}
          <span className="text-[12px] ml-2 font-normal" style={{ color: 'var(--rover-text-tertiary)' }}>
            tokens
          </span>
        </p>
      </div>
      <div className="space-y-1.5">
        {grouped.slice(0, 8).map((g) => {
          const pct = (g.tokens / maxTokens) * 100;
          return (
            <div key={g.type} className="flex items-center gap-3 text-[11px]">
              <span
                className="w-44 truncate flex items-center gap-1.5"
                style={{ color: 'var(--rover-text-secondary)' }}
              >
                {prettyDocType(g.type)}
                {g.anyEstimated && (
                  <span
                    className="text-[8px] px-1 py-[1px] rounded"
                    title="Some documents in this group don't have measured token counts (regenerate to get exact)"
                    style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}
                  >
                    ~
                  </span>
                )}
              </span>
              <div
                className="flex-1 h-1.5 rounded-full overflow-hidden"
                style={{ background: 'var(--rover-surface)' }}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${pct}%`,
                    background: 'linear-gradient(90deg, #ff6b35, #ff8555)',
                  }}
                />
              </div>
              <span
                className="tabular-nums w-20 text-right"
                style={{ color: 'var(--rover-text)' }}
              >
                {g.tokens.toLocaleString()}
              </span>
              <span
                className="tabular-nums w-10 text-right text-[10px]"
                style={{ color: 'var(--rover-text-tertiary)' }}
              >
                ×{g.count}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const DOC_TYPE_LABELS: Record<string, string> = {
  BOQ: 'Bill of Quantities',
  CONTROL_PHILOSOPHY: 'Control Philosophy',
  SYSTEM_ARCHITECTURE: 'System Architecture',
  SLD: 'Single Line Diagram',
  FLOWCHARTS: 'Process Flowcharts',
  IO_LIST: 'I/O List',
  WIRING_SCHEMATICS: 'Wiring Schematics',
  SDS: 'Software Design Spec',
  PID_CHECKLIST: 'P&ID Checklist',
  INSTRUMENT_INDEX: 'Instrument Index',
  CABLE_SCHEDULE: 'Cable Schedule',
  NETWORK_ARCHITECTURE: 'Network Architecture',
  ALARM_EVENT_LIST: 'Alarm & Event List',
  RISK_ASSESSMENT: 'Risk Assessment',
  FAT_DOCUMENT: 'FAT Procedure',
  SAT_CHECKLIST: 'SAT Checklist',
  OM_MANUAL: 'O&M Manual',
  FSRS: 'Functional Safety Spec',
  CYBERSECURITY_ASSESSMENT: 'Cybersecurity Assessment',
  TRAINING_MATERIALS: 'Training Materials',
};

function prettyDocType(type: string): string {
  return DOC_TYPE_LABELS[type] ?? type;
}
