import React, { useState } from 'react';
import {
  Building2, Wrench, RefreshCw, Plus, Search, Settings,
  Flame, Droplets, Zap, UtensilsCrossed, Pill, FlaskConical,
  Building, Factory, Mountain, Anchor, Globe, Star, Sparkles,
} from 'lucide-react';
import type {
  ProjectWizardData,
  ProjectType,
  ProjectScope,
  Industry,
  ProjectPhase,
  EstimatedValue,
} from '../../../types/project-studio';

interface StepProps {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: 'var(--rover-text-secondary)',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  marginBottom: '12px',
};

const sectionTitleStyle: React.CSSProperties = {
  color: 'var(--rover-text)',
  fontSize: '14px',
  fontWeight: 600,
  marginBottom: '12px',
};

const OptionalBadge = () => (
  <span style={{
    background: 'rgba(255, 107, 53, 0.15)',
    color: '#ff6b35',
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    padding: '2px 8px',
    borderRadius: '999px',
    marginLeft: '8px',
    verticalAlign: 'middle',
  }}>
    Optional
  </span>
);

// ── Project Type cards ─────────────────────────────────────────
const PROJECT_TYPES: { value: ProjectType; label: string; icon: React.ReactNode }[] = [
  { value: 'new_installation',    label: 'New Installation',           icon: <Building2 size={22} /> },
  { value: 'upgrade_retrofit',    label: 'System Upgrade / Retrofit',  icon: <Wrench size={22} /> },
  { value: 'migration',           label: 'Migration / Platform Change', icon: <RefreshCw size={22} /> },
  { value: 'expansion',           label: 'Expansion / Extension',      icon: <Plus size={22} /> },
  { value: 'feasibility_study',   label: 'Feasibility Study',          icon: <Search size={22} /> },
  { value: 'maintenance_support', label: 'Maintenance & Support',      icon: <Settings size={22} /> },
];

// ── Project Scope pills ────────────────────────────────────────
const SCOPE_OPTIONS: { value: ProjectScope; label: string }[] = [
  { value: 'plc_programming',   label: 'PLC Programming' },
  { value: 'scada_hmi',         label: 'SCADA/HMI' },
  { value: 'electrical_design', label: 'Electrical Design' },
  { value: 'instrumentation',   label: 'Instrumentation' },
  { value: 'network_comms',     label: 'Network & Communications' },
  { value: 'safety_sis',        label: 'Safety Systems (SIS/SIL)' },
  { value: 'drive_systems',     label: 'Drive Systems' },
  { value: 'mcc_panel',         label: 'MCC/Panel Design' },
  { value: 'field_wiring',      label: 'Field Wiring' },
  { value: 'commissioning_only', label: 'Commissioning Only' },
];

// ── Industry cards ─────────────────────────────────────────────
const INDUSTRY_OPTIONS: { value: Industry; label: string; icon: React.ReactNode }[] = [
  { value: 'oil_gas',             label: 'Oil & Gas',           icon: <Flame size={20} /> },
  { value: 'water_wastewater',    label: 'Water & Wastewater',  icon: <Droplets size={20} /> },
  { value: 'power_energy',        label: 'Power & Energy',      icon: <Zap size={20} /> },
  { value: 'food_beverage',       label: 'Food & Beverage',     icon: <UtensilsCrossed size={20} /> },
  { value: 'pharmaceutical',      label: 'Pharmaceutical',      icon: <Pill size={20} /> },
  { value: 'chemical',            label: 'Chemical',            icon: <FlaskConical size={20} /> },
  { value: 'building_automation', label: 'Building Automation', icon: <Building size={20} /> },
  { value: 'manufacturing',       label: 'Manufacturing',       icon: <Factory size={20} /> },
  { value: 'mining',              label: 'Mining',              icon: <Mountain size={20} /> },
  { value: 'marine',              label: 'Marine',              icon: <Anchor size={20} /> },
  { value: 'entertainment',       label: 'Entertainment',       icon: <Star size={20} /> },
  { value: 'other',               label: 'Other',               icon: <Globe size={20} /> },
];

// ── Phase pills ────────────────────────────────────────────────
const PHASE_OPTIONS: { value: ProjectPhase; label: string }[] = [
  { value: 'concept_feed',     label: 'Concept / FEED' },
  { value: 'detailed_design',  label: 'Detailed Design' },
  { value: 'procurement',      label: 'Procurement' },
  { value: 'installation',     label: 'Installation' },
  { value: 'commissioning',    label: 'Commissioning' },
  { value: 'handover_asbuilt', label: 'Handover / As-Built' },
];

// ── Value dropdown ─────────────────────────────────────────────
const VALUE_OPTIONS: { value: EstimatedValue; label: string }[] = [
  { value: 'lt_50k',   label: '< AED 200K' },
  { value: '50k_250k', label: 'AED 200K – AED 1M' },
  { value: '250k_1m',  label: 'AED 1M – AED 4M' },
  { value: '1m_5m',    label: 'AED 4M – AED 20M' },
  { value: 'gt_5m',    label: '> AED 20M' },
];

const selectCardStyle = (selected: boolean): React.CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  padding: '16px 12px',
  borderRadius: '12px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? 'rgba(255, 107, 53, 0.1)' : 'var(--rover-glass)',
  cursor: 'pointer',
  transition: 'all 0.15s',
  color: selected ? '#ff6b35' : 'var(--rover-text-secondary)',
  textAlign: 'center',
  fontSize: '12px',
  fontWeight: selected ? 600 : 400,
  backdropFilter: 'blur(12px)',
});

const pillStyle = (selected: boolean): React.CSSProperties => ({
  padding: '7px 14px',
  borderRadius: '999px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? 'rgba(255, 107, 53, 0.12)' : 'var(--rover-glass)',
  color: selected ? '#ff6b35' : 'var(--rover-text-secondary)',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: selected ? 600 : 400,
  transition: 'all 0.15s',
  userSelect: 'none',
  whiteSpace: 'nowrap',
});

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--rover-glass)',
  border: '1px solid var(--rover-glass-border)',
  borderRadius: '12px',
  padding: '12px 16px',
  color: 'var(--rover-text)',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  fontFamily: 'inherit',
  appearance: 'none',
  WebkitAppearance: 'none',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 14px center',
  paddingRight: '36px',
};

const textareaStyle: React.CSSProperties = {
  width: '100%',
  background: 'var(--rover-glass)',
  border: '1px solid var(--rover-glass-border)',
  borderRadius: '12px',
  padding: '12px 16px',
  color: 'var(--rover-text)',
  fontSize: '13px',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  fontFamily: 'inherit',
  resize: 'vertical',
  minHeight: '90px',
};

const focusStyle: React.CSSProperties = {
  borderColor: '#ff6b35',
  boxShadow: '0 0 0 3px rgba(255, 107, 53, 0.15)',
};

// ── Toggle scope array ─────────────────────────────────────────
function toggleArrayItem<T>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
}

// ── AI Suggest keyword matchers ────────────────────────────────
function suggestProjectType(text: string): ProjectType {
  const t = text.toLowerCase();
  if (/upgrade|retrofit|replace|migration|modernize|existing/.test(t)) return 'upgrade_retrofit';
  if (/expand|extend|add\b|scale/.test(t)) return 'expansion';
  if (/feasibility|study|concept|assess/.test(t)) return 'feasibility_study';
  if (/maintenance|support|service|repair/.test(t)) return 'maintenance_support';
  if (/migration|platform|change|transition/.test(t)) return 'migration';
  if (/new|greenfield|install|build/.test(t)) return 'new_installation';
  return 'new_installation';
}

function suggestIndustry(text: string): Industry {
  const t = text.toLowerCase();
  if (/oil|gas|petroleum|refinery|lng|offshore/.test(t)) return 'oil_gas';
  if (/water|wastewater|sewage|desalination|irrigation/.test(t)) return 'water_wastewater';
  if (/power|energy|substation|grid|solar|wind/.test(t)) return 'power_energy';
  if (/food|beverage|dairy|bottling|packaging/.test(t)) return 'food_beverage';
  if (/pharma|pharmaceutical|medicine|lab/.test(t)) return 'pharmaceutical';
  if (/chemical|petrochemical|resin|polymer/.test(t)) return 'chemical';
  if (/building|hvac|bms|facility|commercial/.test(t)) return 'building_automation';
  if (/manufacturing|factory|production|assembly/.test(t)) return 'manufacturing';
  if (/mining|quarry|mineral/.test(t)) return 'mining';
  if (/marine|ship|port|vessel/.test(t)) return 'marine';
  if (/entertainment|theme park|stadium|venue|hotel|resort/.test(t)) return 'entertainment';
  return 'other';
}

// ── SuggestButton component ────────────────────────────────────
interface SuggestButtonProps {
  onSuggest: () => string | null;
  confirmLabel: string | null;
}

const SuggestButton: React.FC<SuggestButtonProps> = ({ onSuggest, confirmLabel }) => {
  return (
    <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
      <button
        type="button"
        onClick={onSuggest}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          background: 'rgba(255, 107, 53, 0.08)',
          border: '1px solid rgba(255, 107, 53, 0.25)',
          borderRadius: '999px',
          padding: '4px 12px',
          color: '#ff6b35',
          fontSize: '11px',
          fontWeight: 500,
          opacity: 0.85,
          cursor: 'pointer',
          fontFamily: 'inherit',
          transition: 'all 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.85'; }}
      >
        <Sparkles size={11} />
        Not sure? Suggest based on your project
      </button>
      {confirmLabel && (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          background: 'rgba(48, 209, 88, 0.12)',
          border: '1px solid rgba(48, 209, 88, 0.3)',
          borderRadius: '999px',
          padding: '3px 10px',
          color: '#30d158',
          fontSize: '11px',
          fontWeight: 600,
        }}>
          ✓ Suggested: {confirmLabel}
        </span>
      )}
    </div>
  );
};

const Step2_TypeScope: React.FC<StepProps> = ({ data, updateField }) => {
  const [selectFocused, setSelectFocused] = useState(false);
  const [typeSuggested, setTypeSuggested] = useState<string | null>(null);
  const [industrySuggested, setIndustrySuggested] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const combinedText = `${data.projectName} ${data.projectDescription}`;

  const handleSuggestType = () => {
    const suggested = suggestProjectType(combinedText);
    updateField('projectType', suggested);
    const label = PROJECT_TYPES.find(t => t.value === suggested)?.label ?? suggested;
    setTypeSuggested(label);
    setTimeout(() => setTypeSuggested(null), 3000);
    return label;
  };

  const handleSuggestIndustry = () => {
    const suggested = suggestIndustry(combinedText);
    updateField('industry', suggested);
    const label = INDUSTRY_OPTIONS.find(i => i.value === suggested)?.label ?? suggested;
    setIndustrySuggested(label);
    setTimeout(() => setIndustrySuggested(null), 3000);
    return label;
  };

  const isRetrofitOrMaintenance =
    data.projectType === 'upgrade_retrofit' || data.projectType === 'maintenance_support';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>

      {/* ── 1. Project Type ────────────────────────────────── */}
      <div data-wizard-field="projectType">
        <p style={{ ...sectionTitleStyle, marginBottom: '8px' }}>Project Type</p>
        <SuggestButton
          onSuggest={handleSuggestType}
          confirmLabel={typeSuggested}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {PROJECT_TYPES.map(pt => (
            <div
              key={pt.value}
              style={selectCardStyle(data.projectType === pt.value)}
              onClick={() => updateField('projectType', pt.value)}
            >
              <span>{pt.icon}</span>
              <span style={{ lineHeight: '1.3' }}>{pt.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 2. Project Scope ───────────────────────────────── */}
      <div data-wizard-field="projectScope">
        <p style={sectionTitleStyle}>Project Scope</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {SCOPE_OPTIONS.map(s => (
            <div
              key={s.value}
              style={pillStyle(data.projectScope.includes(s.value))}
              onClick={() => updateField('projectScope', toggleArrayItem(data.projectScope, s.value))}
            >
              {s.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── 2b. Existing System Details (conditional) ──────── */}
      {isRetrofitOrMaintenance && (
        <div style={{
          background: 'var(--rover-glass)',
          border: '1px solid var(--rover-glass-border)',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}>
          <p style={{ ...sectionTitleStyle, marginBottom: 0 }}>Existing System Details</p>

          {/* Existing System Description */}
          <div>
            <label style={labelStyle}>Existing System Description</label>
            <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
              Describe the existing installed system, equipment, PLC/SCADA platform, age, and current issues
            </p>
            <textarea
              value={data.existingSystemDescription}
              onChange={e => updateField('existingSystemDescription', e.target.value)}
              onFocus={() => setFocusedField('existingDesc')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g. Existing Siemens S7-300 PLC system installed in 2008, controlling 3 pump stations. Current issues include legacy hardware failures and no remote monitoring capability…"
              rows={4}
              style={{
                ...textareaStyle,
                ...(focusedField === 'existingDesc' ? focusStyle : {}),
              }}
            />
            {data.existingSystemDescription.trim().length > 0 &&
              data.existingSystemDescription.trim().length < 20 && (
              <p style={{ color: '#ff453a', fontSize: '12px', marginTop: '6px' }}>
                Minimum 20 characters required.
              </p>
            )}
          </div>

          {/* Required Scope of Changes */}
          <div>
            <label style={labelStyle}>Required Scope of Changes</label>
            <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
              Describe what needs to change, be replaced, or upgraded
            </p>
            <textarea
              value={data.requiredChangesScope}
              onChange={e => updateField('requiredChangesScope', e.target.value)}
              onFocus={() => setFocusedField('changesScope')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g. Replace S7-300 with S7-1500, migrate existing SCADA to Ignition, add remote I/O modules, update all field wiring…"
              rows={4}
              style={{
                ...textareaStyle,
                ...(focusedField === 'changesScope' ? focusStyle : {}),
              }}
            />
            {data.requiredChangesScope.trim().length > 0 &&
              data.requiredChangesScope.trim().length < 20 && (
              <p style={{ color: '#ff453a', fontSize: '12px', marginTop: '6px' }}>
                Minimum 20 characters required.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── 3. Industry / Application ─────────────────────── */}
      <div data-wizard-field="industry">
        <p style={{ ...sectionTitleStyle, marginBottom: '8px' }}>Industry / Application</p>
        <SuggestButton
          onSuggest={handleSuggestIndustry}
          confirmLabel={industrySuggested}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
          {INDUSTRY_OPTIONS.map(ind => (
            <div
              key={ind.value}
              style={{ ...selectCardStyle(data.industry === ind.value), padding: '14px 10px' }}
              onClick={() => updateField('industry', ind.value)}
            >
              <span>{ind.icon}</span>
              <span style={{ fontSize: '11px', lineHeight: '1.3' }}>{ind.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 4. Project Phase ───────────────────────────────── */}
      <div data-wizard-field="projectPhase">
        <p style={sectionTitleStyle}>Project Phase</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {PHASE_OPTIONS.map(ph => (
            <div
              key={ph.value}
              style={pillStyle(data.projectPhase === ph.value)}
              onClick={() => updateField('projectPhase', ph.value)}
            >
              {ph.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── 5. Estimated Project Value ────────────────────── */}
      <div>
        <label style={{ ...labelStyle, display: 'flex', alignItems: 'center' }}>
          Estimated Project Value
          <OptionalBadge />
        </label>
        <select
          value={data.estimatedValue}
          onChange={e => updateField('estimatedValue', e.target.value)}
          onFocus={() => setSelectFocused(true)}
          onBlur={() => setSelectFocused(false)}
          style={{
            ...inputStyle,
            maxWidth: '320px',
            ...(selectFocused ? { borderColor: '#ff6b35', boxShadow: '0 0 0 3px rgba(255, 107, 53, 0.15)' } : {}),
          }}
        >
          <option value="" style={{ background: '#1a1a1a' }}>Select estimated value…</option>
          {VALUE_OPTIONS.map(v => (
            <option key={v.value} value={v.value} style={{ background: '#1a1a1a' }}>{v.label}</option>
          ))}
        </select>
      </div>

    </div>
  );
};

export default Step2_TypeScope;
