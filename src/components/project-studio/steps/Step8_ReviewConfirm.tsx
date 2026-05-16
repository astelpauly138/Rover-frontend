import React from 'react';
import {
  MapPin,
  Building2,
  Cpu,
  ShieldAlert,
  Activity,
  ClipboardCheck,
  FileOutput,
  CheckCircle2,
  Pencil,
  Lock,
  FileText,
  // Output document icons (referenced by name in unlockLogic)
  ClipboardList,
  BookOpen,
  Network,
  Zap,
  GitBranch,
  Table,
  Cable,
  Code2,
  CheckSquare,
  Gauge,
  Plug,
  Server,
  BellRing,
  FlaskConical,
  BookMarked,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ProjectWizardData, OutputDocument } from '../../../types/project-studio';
import { findFieldTarget, requestFieldHighlight } from '../../../lib/wizardFieldHighlight';

// Map icon-name strings (from unlockLogic) → Lucide React components
const ICON_MAP: Record<string, LucideIcon> = {
  ClipboardList, BookOpen, Network, Zap, GitBranch, Table, Cable, Code2,
  CheckSquare, Gauge, Plug, Server, BellRing, ShieldAlert, FlaskConical,
  ClipboardCheck, BookMarked, ShieldCheck, Lock, GraduationCap,
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface Step8Props {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
  onEditStep: (step: number) => void;
  unlockedOutputs: OutputDocument[];
}

// ─── Shared style tokens ──────────────────────────────────────────────────────

const glassCardStyle: React.CSSProperties = {
  background: 'var(--rover-glass)',
  border: '1px solid var(--rover-glass-border)',
  borderRadius: '16px',
  padding: '20px',
};

const rowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '140px 1fr',
  gap: '8px',
  fontSize: '12px',
  marginBottom: '8px',
  alignItems: 'start',
};

const rowLabelStyle: React.CSSProperties = {
  color: 'var(--rover-text-tertiary)',
  fontWeight: 500,
  paddingTop: '1px',
};

const rowValueStyle: React.CSSProperties = {
  color: 'var(--rover-text)',
};

const pillStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 10px',
  borderRadius: '999px',
  background: 'rgba(255, 107, 53, 0.12)',
  border: '1px solid rgba(255, 107, 53, 0.3)',
  color: '#ff6b35',
  fontSize: '11px',
  fontWeight: 500,
  marginRight: '6px',
  marginBottom: '4px',
};

// ─── Label display lookup maps ────────────────────────────────────────────────

const PROJECT_TYPE_LABELS: Record<string, string> = {
  new_installation: 'New Installation',
  upgrade_retrofit: 'Upgrade / Retrofit',
  migration: 'Migration',
  expansion: 'Expansion',
  feasibility_study: 'Feasibility Study',
  maintenance_support: 'Maintenance Support',
};

const INDUSTRY_LABELS: Record<string, string> = {
  oil_gas: 'Oil & Gas',
  water_wastewater: 'Water / Wastewater',
  power_energy: 'Power & Energy',
  food_beverage: 'Food & Beverage',
  pharmaceutical: 'Pharmaceutical',
  chemical: 'Chemical',
  building_automation: 'Building Automation',
  manufacturing: 'Manufacturing',
  mining: 'Mining',
  marine: 'Marine',
  other: 'Other',
};

const PHASE_LABELS: Record<string, string> = {
  concept_feed: 'Concept / FEED',
  detailed_design: 'Detailed Design',
  procurement: 'Procurement',
  installation: 'Installation',
  commissioning: 'Commissioning',
  handover_asbuilt: 'Handover / As-Built',
};

const IO_LABELS: Record<string, string> = {
  lt_50: '< 50 I/O',
  '50_200': '50 – 200 I/O',
  '200_500': '200 – 500 I/O',
  '500_1000': '500 – 1 000 I/O',
  '1000_2000': '1 000 – 2 000 I/O',
  gt_2000: '> 2 000 I/O',
};

const SAFETY_CLASS_LABELS: Record<string, string> = {
  standard: 'Standard',
  sis_sil: 'SIS / SIL',
  both: 'Standard + SIS/SIL',
};


const ALARM_STD_LABELS: Record<string, string> = {
  eemua_191: 'EEMUA 191',
  isa_18_2: 'ISA-18.2',
  site_specific: 'Site-Specific',
};

const HAZOP_LABELS: Record<string, string> = {
  already_done: 'Already Done',
  to_be_done: 'To Be Done',
  not_required: 'Not Required',
};

const LANGUAGE_LABELS: Record<string, string> = {
  english: 'English',
  arabic: 'Arabic',
  french: 'French',
  german: 'German',
  other: 'Other',
};

const UNIT_LABELS: Record<string, string> = {
  si_metric: 'SI (Metric)',
  imperial: 'Imperial',
  mixed: 'Mixed',
};

const PLC_LABELS: Record<string, string> = {
  siemens_tia: 'Siemens TIA',
  rockwell_studio5000: 'Rockwell Studio 5000',
  schneider_ecostruxure: 'Schneider EcoStruxure',
  abb_automation_builder: 'ABB Automation Builder',
  mitsubishi_gx_works: 'Mitsubishi GX Works',
  omron_sysmac: 'Omron Sysmac',
  beckhoff_twincat: 'Beckhoff TwinCAT',
  codesys: 'CoDeSys',
  other: 'Other',
};

const DELIVERABLE_LABELS: Record<string, string> = {
  pdf: 'PDF',
  docx: 'Word (.docx)',
  xlsx: 'Excel (.xlsx)',
  dwg: 'AutoCAD (.dwg)',
  vsdx: 'Visio (.vsdx)',
  native_plc: 'Native PLC File',
};

const OPERATING_MODE_LABELS: Record<string, string> = {
  auto: 'Auto',
  manual: 'Manual',
  semi_auto: 'Semi-Auto',
  remote: 'Remote',
  local: 'Local',
  maintenance: 'Maintenance',
  safe_state: 'Safe State',
};

// TRAINING_LABELS used for future training summary display
const _TRAINING_LABELS: Record<string, string> = {
  operator: 'Operator',
  maintenance: 'Maintenance',
  plc_scada_advanced: 'PLC/SCADA Advanced',
};
void _TRAINING_LABELS;

// ─── fmt helper ───────────────────────────────────────────────────────────────

function fmt(
  val: string | string[] | boolean | number | null | undefined,
  labelMap?: Record<string, string>,
): React.ReactNode {
  if (val === null || val === undefined || val === '') {
    return <span style={{ color: 'var(--rover-text-tertiary)' }}>—</span>;
  }
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return String(val);
  if (Array.isArray(val)) {
    if (val.length === 0) return <span style={{ color: 'var(--rover-text-tertiary)' }}>—</span>;
    return (
      <span>
        {val.map((v) => (
          <span key={v} style={pillStyle}>
            {labelMap ? (labelMap[v] ?? String(v).replace(/_/g, ' ')) : String(v).replace(/_/g, ' ')}
          </span>
        ))}
      </span>
    );
  }
  const str = String(val);
  return labelMap ? (labelMap[str] ?? str.replace(/_/g, ' ')) : str.replace(/_/g, ' ');
}

// ─── Row component ────────────────────────────────────────────────────────────

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={rowStyle}>
      <span style={rowLabelStyle}>{label}</span>
      <span style={rowValueStyle}>{value}</span>
    </div>
  );
}

// ─── Summary card ─────────────────────────────────────────────────────────────

const STEP_ICONS: Record<number, React.ReactNode> = {
  1: <Building2 size={15} color="#ff6b35" />,
  2: <Activity size={15} color="#ff6b35" />,
  3: <Cpu size={15} color="#ff6b35" />,
  4: <ShieldAlert size={15} color="#ff6b35" />,
  5: <Activity size={15} color="#ff6b35" />,
  6: <ClipboardCheck size={15} color="#ff6b35" />,
  7: <FileOutput size={15} color="#ff6b35" />,
};

interface SummaryCardProps {
  stepNumber: number;
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}
const SummaryCard: React.FC<SummaryCardProps> = ({ stepNumber, title, onEdit, children }) => (
  <div style={glassCardStyle}>
    {/* Header */}
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '14px',
      paddingBottom: '12px',
      borderBottom: '1px solid var(--rover-glass-border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{
          width: '28px',
          height: '28px',
          borderRadius: '7px',
          background: 'rgba(255,107,53,0.12)',
          border: '1px solid rgba(255,107,53,0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          {STEP_ICONS[stepNumber]}
        </div>
        <div>
          <span style={{
            display: 'block',
            fontSize: '10px',
            color: '#ff6b35',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            lineHeight: 1,
            marginBottom: '2px',
          }}>
            Step {stepNumber}
          </span>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--rover-text)' }}>
            {title}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onEdit}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          padding: '5px 12px',
          borderRadius: '8px',
          border: '1px solid rgba(255,107,53,0.35)',
          background: 'rgba(255,107,53,0.08)',
          color: '#ff6b35',
          fontSize: '12px',
          fontWeight: 600,
          cursor: 'pointer',
          fontFamily: 'inherit',
          transition: 'background 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,107,53,0.18)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(255,107,53,0.08)'; }}
      >
        <Pencil size={11} />
        Edit
      </button>
    </div>

    {/* Field rows — 2-col grid */}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 24px' }}>
      {children}
    </div>
  </div>
);

// ─── Output document badge ────────────────────────────────────────────────────

const OutputBadge: React.FC<{ doc: OutputDocument; onEditStep: (step: number) => void }> = ({ doc, onEditStep }) => {
  const [hovered, setHovered] = React.useState(false);
  const isOptional = !doc.unlocked;

  // Build a click handler — optional docs jump to the first missing field's step
  const handleClick = () => {
    if (!isOptional || doc.missingFields.length === 0) return;
    const target = findFieldTarget(doc.missingFields[0]);
    if (target) {
      onEditStep(target.step);
      requestFieldHighlight(target.fieldKey);
    }
  };

  return (
    <div
      style={{ position: 'relative' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        onClick={handleClick}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 12px',
          borderRadius: '10px',
          border: doc.unlocked
            ? '1px solid rgba(48,209,88,0.3)'
            : '1px solid var(--rover-glass-border)',
          background: doc.unlocked
            ? 'rgba(48,209,88,0.07)'
            : 'var(--rover-glass)',
          transition: 'all 0.15s',
          cursor: isOptional ? 'pointer' : 'default',
        }}
        onMouseEnterCapture={isOptional ? (e) => { (e.currentTarget as HTMLDivElement).style.borderColor = '#ff6b35'; (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,107,53,0.06)'; } : undefined}
        onMouseLeaveCapture={isOptional ? (e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--rover-glass-border)'; (e.currentTarget as HTMLDivElement).style.background = 'var(--rover-glass)'; } : undefined}
      >
        <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18 }}>
          {(() => {
            const Icon = ICON_MAP[doc.icon] ?? FileText;
            return <Icon size={14} color={doc.unlocked ? '#30d158' : 'var(--rover-text-tertiary)'} />;
          })()}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            margin: 0,
            fontSize: '12px',
            fontWeight: 600,
            color: doc.unlocked ? '#30d158' : 'var(--rover-text-secondary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {doc.name}
          </p>
          <p style={{ margin: '1px 0 0', fontSize: '10px', color: 'var(--rover-text-tertiary)' }}>
            {doc.estimatedTime}
          </p>
        </div>
        {doc.unlocked ? (
          <span style={{
            flexShrink: 0,
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: '#30d158',
            background: 'rgba(48,209,88,0.12)',
            padding: '2px 8px',
            borderRadius: '999px',
          }}>
            Required
          </span>
        ) : (
          <span style={{
            flexShrink: 0,
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.05em',
            textTransform: 'uppercase',
            color: 'var(--rover-text-tertiary)',
            background: 'var(--rover-glass)',
            padding: '2px 8px',
            borderRadius: '999px',
          }}>
            Optional
          </span>
        )}
      </div>

      {/* Tooltip — locked docs with missing fields */}
      {!doc.unlocked && hovered && doc.missingFields.length > 0 && (
        <div style={{
          position: 'absolute',
          bottom: 'calc(100% + 8px)',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#111',
          border: '1px solid var(--rover-glass-border)',
          borderRadius: '10px',
          padding: '10px 14px',
          zIndex: 200,
          boxShadow: '0 6px 24px rgba(0,0,0,0.55)',
          pointerEvents: 'none',
          minWidth: '180px',
        }}>
          <p style={{ margin: '0 0 5px', fontSize: '10px', fontWeight: 700, color: 'var(--rover-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Missing:
          </p>
          {doc.missingFields.map((f, i) => (
            <p key={i} style={{ margin: '2px 0', fontSize: '11px', color: '#ff6b35' }}>
              • {f}
            </p>
          ))}
          {/* Caret */}
          <div style={{
            position: 'absolute',
            bottom: '-5px',
            left: '50%',
            transform: 'translateX(-50%) rotate(45deg)',
            width: '9px',
            height: '9px',
            background: '#111',
            borderRight: '1px solid var(--rover-glass-border)',
            borderBottom: '1px solid var(--rover-glass-border)',
          }} />
        </div>
      )}
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const Step8_ReviewConfirm: React.FC<Step8Props> = ({ data, onEditStep, unlockedOutputs }) => {
  const unlockedCount = unlockedOutputs.filter(d => d.unlocked).length;
  const totalCount = unlockedOutputs.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

      {/* ── Hero banner ── */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(255,107,53,0.12) 0%, rgba(255,107,53,0.04) 100%)',
        border: '1px solid rgba(255,107,53,0.25)',
        borderRadius: '14px',
        padding: '20px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <CheckCircle2 size={30} color="#ff6b35" />
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--rover-text)' }}>
              {data.projectName || 'Unnamed Project'}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', marginTop: '4px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
              {data.clientName && <span>{data.clientName}</span>}
              {(data.projectCity || data.projectCountry) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={11} />
                  {[data.projectCity, data.projectCountry].filter(Boolean).join(', ')}
                </span>
              )}
              {data.referenceTag && <span style={{ color: '#ff6b35' }}>{data.referenceTag}</span>}
            </div>
          </div>
        </div>
        {totalCount > 0 && (
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: '#ff6b35' }}>
              {unlockedCount}
              <span style={{ fontSize: '13px', color: 'var(--rover-text-secondary)', fontWeight: 400 }}>
                {' '}/ {totalCount}
              </span>
            </p>
            <p style={{ margin: 0, fontSize: '10px', color: 'var(--rover-text-secondary)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Documents Required
            </p>
          </div>
        )}
      </div>

      {/* ── Step 1: Project Identity ── */}
      <SummaryCard stepNumber={1} title="Project Identity" onEdit={() => onEditStep(1)}>
        <Row label="Project Name" value={fmt(data.projectName)} />
        <Row label="Client" value={fmt(data.clientName)} />
        <Row label="Company" value={fmt(data.companyName)} />
        <Row label="Location" value={fmt([data.projectCity, data.projectCountry].filter(Boolean).join(', ') || '')} />
        <div style={{ gridColumn: '1 / -1' }}>
          <Row
            label="Description"
            value={
              data.projectDescription
                ? <span style={{ whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                    {data.projectDescription.length > 140
                      ? data.projectDescription.slice(0, 140) + '…'
                      : data.projectDescription}
                  </span>
                : <span style={{ color: 'var(--rover-text-tertiary)' }}>—</span>
            }
          />
        </div>
      </SummaryCard>

      {/* ── Step 2: Type & Scope ── */}
      <SummaryCard stepNumber={2} title="Type & Scope" onEdit={() => onEditStep(2)}>
        <Row label="Project Type" value={fmt(data.projectType, PROJECT_TYPE_LABELS)} />
        <Row label="Industry" value={fmt(data.industry, INDUSTRY_LABELS)} />
        <Row label="Phase" value={fmt(data.projectPhase, PHASE_LABELS)} />
        <Row
          label="Scope Items"
          value={data.projectScope.length > 0 ? `${data.projectScope.length} selected` : fmt('')}
        />
      </SummaryCard>

      {/* ── Step 3: System & Technology ── */}
      <SummaryCard stepNumber={3} title="System & Technology" onEdit={() => onEditStep(3)}>
        <Row label="PLC Platforms" value={fmt(data.plcPlatforms, PLC_LABELS)} />
        <Row label="I/O Count" value={fmt(data.ioCount, IO_LABELS)} />
        <Row
          label="Control Panel"
          value={
            data.controlPanelRequired === true
              ? `Yes${data.numberOfPanels ? ` — ${data.numberOfPanels} panel(s)` : ''}`
              : fmt(data.controlPanelRequired)
          }
        />
        <Row
          label="Protocols"
          value={data.communicationProtocols.length > 0
            ? `${data.communicationProtocols.length} selected`
            : fmt('')}
        />
      </SummaryCard>

      {/* ── Step 4: Safety & Hazardous ── */}
      <SummaryCard stepNumber={4} title="Safety & Hazardous" onEdit={() => onEditStep(4)}>
        <Row label="Safety Class." value={fmt(data.safetyClassification, SAFETY_CLASS_LABELS)} />
        <Row label="Hazardous Area" value={fmt(data.hazardousAreaPresent)} />
        <Row label="ESD Required" value={fmt(data.esdRequired)} />
        <Row label="Fire & Gas" value={fmt(data.fireGasDetection)} />
      </SummaryCard>

      {/* ── Step 5: Control & Alarm Requirements ── */}
      <SummaryCard stepNumber={5} title="Control & Alarm Requirements" onEdit={() => onEditStep(5)}>
        <Row
          label="Operating Modes"
          value={
            data.operatingModes.length > 0
              ? <span>{data.operatingModes.map(m => (
                  <span key={m} style={pillStyle}>{OPERATING_MODE_LABELS[m] ?? m}</span>
                ))}</span>
              : fmt('')
          }
        />
        <Row
          label="Alarm Mgmt"
          value={
            data.alarmManagement === true && data.alarmStandard
              ? `Yes — ${ALARM_STD_LABELS[data.alarmStandard] ?? data.alarmStandard}`
              : fmt(data.alarmManagement)
          }
        />
      </SummaryCard>

      {/* ── Step 6: Testing & Commissioning ── */}
      <SummaryCard stepNumber={6} title="Testing & Commissioning" onEdit={() => onEditStep(6)}>
        <Row label="FAT" value={fmt(data.fatRequired)} />
        <Row label="SAT" value={fmt(data.satRequired)} />
        <Row label="HAZOP Status" value={fmt(data.hazopStatus, HAZOP_LABELS)} />
        <Row label="O&M Manual" value={fmt(data.omManualRequired)} />
      </SummaryCard>

      {/* ── Step 7: Deliverables & Standards ── */}
      <SummaryCard stepNumber={7} title="Deliverables & Standards" onEdit={() => onEditStep(7)}>
        <Row label="Formats" value={fmt(data.deliverableFormats, DELIVERABLE_LABELS)} />
        <Row label="Language" value={fmt(data.language, LANGUAGE_LABELS)} />
        <Row label="Units" value={fmt(data.units, UNIT_LABELS)} />
        <Row
          label="Target Date"
          value={
            data.targetCompletionDate
              ? new Date(data.targetCompletionDate).toLocaleDateString('en-GB', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })
              : fmt('')
          }
        />
      </SummaryCard>

      {/* ── Outputs Preview ── */}
      {unlockedOutputs.length > 0 && (
        <div>
          {/* Section separator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '8px 0 16px' }}>
            <div style={{ flex: 1, height: '1px', background: 'var(--rover-glass-border)' }} />
            <span style={{
              fontSize: '10px',
              fontWeight: 700,
              color: 'var(--rover-text-secondary)',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              whiteSpace: 'nowrap',
            }}>
              Generated Documents Plan
            </span>
            <div style={{ flex: 1, height: '1px', background: 'var(--rover-glass-border)' }} />
          </div>

          {/* Two-pill summary — required vs optional */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            marginBottom: 16,
          }}>
            {/* Required */}
            <div style={{
              padding: '14px 16px',
              borderRadius: 12,
              background: 'rgba(48,209,88,0.08)',
              border: '1px solid rgba(48,209,88,0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}>
              <CheckCircle2 size={22} color="#30d158" />
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: '#30d158', lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {unlockedCount}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--rover-text-secondary)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 4 }}>
                  Required for this project
                </div>
              </div>
            </div>

            {/* Optional */}
            <div style={{
              padding: '14px 16px',
              borderRadius: 12,
              background: 'var(--rover-glass)',
              border: '1px solid var(--rover-glass-border)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}>
              <FileText size={22} color="var(--rover-text-tertiary)" />
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--rover-text)', lineHeight: 1, letterSpacing: '-0.02em' }}>
                  {totalCount - unlockedCount}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--rover-text-tertiary)', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: 4 }}>
                  Optional · add if needed
                </div>
              </div>
            </div>
          </div>

          {/* Badges grid — unlocked first */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '8px',
          }}>
            {[
              ...unlockedOutputs.filter(d => d.unlocked),
              ...unlockedOutputs.filter(d => !d.unlocked),
            ].map(doc => (
              <OutputBadge key={doc.id} doc={doc} onEditStep={onEditStep} />
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

export default Step8_ReviewConfirm;
