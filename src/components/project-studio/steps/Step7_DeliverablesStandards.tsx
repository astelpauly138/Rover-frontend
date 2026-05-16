import React, { useState } from 'react';
import type {
  ProjectWizardData,
  DocStandard,
  DrawingStandard,
  DeliverableFormat,
  Language,
  UnitSystem,
  RevisionSystem,
} from '../../../types/project-studio';

interface StepProps {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
}

// ─── Shared style tokens ──────────────────────────────────────────────────────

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
};

const focusStyle: React.CSSProperties = {
  borderColor: '#ff6b35',
  boxShadow: '0 0 0 3px rgba(255, 107, 53, 0.15)',
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  color: 'var(--rover-text-secondary)',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  marginBottom: '10px',
};

const sectionTitleStyle: React.CSSProperties = {
  color: 'var(--rover-text)',
  fontSize: '14px',
  fontWeight: 500,
  marginBottom: '16px',
};

const errorStyle: React.CSSProperties = {
  color: '#ff453a',
  fontSize: '12px',
  marginTop: '6px',
};

const glassCard: React.CSSProperties = {
  background: 'var(--rover-glass)',
  border: '1px solid var(--rover-glass-border)',
  borderRadius: '16px',
  padding: '20px',
};

const selectArrowBg = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`;

// ─── Atoms ────────────────────────────────────────────────────────────────────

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
  }}>
    Optional
  </span>
);

// ─── Option sets ──────────────────────────────────────────────────────────────

const DOC_STANDARD_OPTIONS: { value: DocStandard; label: string; hint: string }[] = [
  { value: 'iec_61131_3', label: 'IEC 61131-3', hint: 'PLC programming languages standard.' },
  { value: 'iec_62443',   label: 'IEC 62443',   hint: 'Industrial cyber-security for OT systems.' },
  { value: 'iso_9001',    label: 'ISO 9001',    hint: 'Quality management system documentation.' },
];

const DRAWING_STANDARD_OPTIONS: { value: DrawingStandard; label: string; hint: string }[] = [
  { value: 'iec_iso',        label: 'IEC / ISO',     hint: 'European/international standard symbols and conventions.' },
  { value: 'ansi_ieee',      label: 'ANSI / IEEE',   hint: 'North-American standard symbols (NEC, NEMA, IEEE).' },
  { value: 'bs',             label: 'BS',            hint: 'British Standards.' },
  { value: 'not_applicable', label: 'Not Applicable', hint: 'No drawing standard required.' },
];

const DELIVERABLE_FORMAT_OPTIONS: { value: DeliverableFormat; label: string; icon: string }[] = [
  { value: 'pdf', label: 'PDF', icon: '📄' },
  { value: 'docx', label: 'Word (.docx)', icon: '📝' },
  { value: 'xlsx', label: 'Excel (.xlsx)', icon: '📊' },
  { value: 'dwg', label: 'AutoCAD (.dwg)', icon: '📐' },
  { value: 'vsdx', label: 'Visio (.vsdx)', icon: '🗂️' },
  { value: 'native_plc', label: 'Native PLC Project File', icon: '💾' },
];

const LANGUAGE_OPTIONS: { value: Language; label: string }[] = [
  { value: 'english', label: 'English' },
  { value: 'arabic', label: 'Arabic' },
  { value: 'french', label: 'French' },
  { value: 'german', label: 'German' },
  { value: 'other', label: 'Other' },
];

const UNIT_SYSTEM_CARDS: { value: UnitSystem; label: string; desc: string; icon: string }[] = [
  { value: 'si_metric', label: 'SI (Metric)', desc: 'kPa, °C, m³/h, kg', icon: '🌐' },
  { value: 'imperial', label: 'Imperial', desc: 'PSI, °F, GPM, lbs', icon: '🇺🇸' },
  { value: 'mixed', label: 'Mixed', desc: 'Both unit systems used', icon: '🔀' },
];

const REVISION_SYSTEM_OPTIONS: { value: RevisionSystem; label: string }[] = [
  { value: 'manual', label: 'Manual (Doc Numbers)' },
  { value: 'git', label: 'Git' },
  { value: 'sharepoint', label: 'SharePoint' },
  { value: 'client_system', label: 'Client System' },
];

// ─── Pill multi-select ────────────────────────────────────────────────────────

interface PillMultiSelectProps<T extends string> {
  options: { value: T; label: string; icon?: string }[];
  selected: T[];
  onChange: (next: T[]) => void;
}
function PillMultiSelect<T extends string>({ options, selected, onChange }: PillMultiSelectProps<T>) {
  const toggle = (v: T) => {
    if (selected.includes(v)) onChange(selected.filter(x => x !== v));
    else onChange([...selected, v]);
  };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {options.map(opt => {
        const isOn = selected.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => toggle(opt.value)}
            style={{
              padding: '7px 16px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: 500,
              border: isOn ? '1px solid #ff6b35' : '1px solid var(--rover-glass-border)',
              background: isOn ? 'rgba(255, 107, 53, 0.18)' : 'var(--rover-glass)',
              color: isOn ? '#ff6b35' : 'var(--rover-text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.18s',
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {opt.icon && <span>{opt.icon}</span>}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Checkbox multi-select ────────────────────────────────────────────────────

interface CheckboxMultiSelectProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T[];
  onChange: (next: T[]) => void;
}
function CheckboxMultiSelect<T extends string>({ options, selected, onChange }: CheckboxMultiSelectProps<T>) {
  const toggle = (v: T) => {
    if (selected.includes(v)) onChange(selected.filter(x => x !== v));
    else onChange([...selected, v]);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {options.map(opt => {
        const checked = selected.includes(opt.value);
        return (
          <label
            key={opt.value}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              padding: '10px 14px',
              borderRadius: '10px',
              border: checked ? '1px solid #ff6b35' : '1px solid var(--rover-glass-border)',
              background: checked ? 'rgba(255,107,53,0.08)' : 'transparent',
              transition: 'all 0.18s',
            }}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() => toggle(opt.value)}
              style={{ accentColor: '#ff6b35', width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <span style={{
              fontSize: '13px',
              color: checked ? 'var(--rover-text)' : 'var(--rover-text-secondary)',
              fontWeight: checked ? 500 : 400,
            }}>
              {opt.label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

// ─── Select dropdown helper ───────────────────────────────────────────────────

interface SelectFieldProps {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}
const SelectField: React.FC<SelectFieldProps> = ({ value, onChange, options, placeholder = 'Select…' }) => {
  const [focused, setFocused] = useState(false);
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        ...inputStyle,
        cursor: 'pointer',
        appearance: 'none',
        WebkitAppearance: 'none',
        backgroundImage: selectArrowBg,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 14px center',
        paddingRight: '36px',
        ...(focused ? focusStyle : {}),
      }}
    >
      <option value="" style={{ background: '#1a1a1a' }}>{placeholder}</option>
      {options.map(o => (
        <option key={o.value} value={o.value} style={{ background: '#1a1a1a' }}>{o.label}</option>
      ))}
    </select>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const Step7_DeliverablesStandards: React.FC<StepProps> = ({ data, updateField }) => {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [notesF, setNotesF] = useState(false);

  const touch = (f: string) => setTouched(prev => ({ ...prev, [f]: true }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* ── Standards ── */}
      <div style={glassCard}>
        <p style={sectionTitleStyle}>Standards</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Documentation Standard */}
          <div>
            <label style={labelStyle}>
              Documentation Standard
              <OptionalBadge />
            </label>
            <CheckboxMultiSelect<DocStandard>
              options={DOC_STANDARD_OPTIONS}
              selected={data.documentationStandards}
              onChange={v => updateField('documentationStandards', v)}
            />
          </div>

          {/* Drawing Standard */}
          <div>
            <label style={labelStyle}>
              Drawing Standard
              <OptionalBadge />
            </label>
            <SelectField
              value={data.drawingStandard}
              onChange={v => updateField('drawingStandard', v)}
              options={DRAWING_STANDARD_OPTIONS}
              placeholder="Select drawing standard…"
            />
          </div>
        </div>
      </div>

      {/* ── Deliverable Format ── */}
      <div data-wizard-field="deliverableFormats">
        <label style={labelStyle}>Deliverable Format</label>
        <PillMultiSelect<DeliverableFormat>
          options={DELIVERABLE_FORMAT_OPTIONS}
          selected={data.deliverableFormats}
          onChange={v => { updateField('deliverableFormats', v); touch('formats'); }}
        />
        {touched.formats && data.deliverableFormats.length === 0 && (
          <p style={errorStyle}>Select at least one deliverable format.</p>
        )}
      </div>

      {/* ── Language ── */}
      <div data-wizard-field="language">
        <label style={labelStyle}>Language</label>
        <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '-6px 0 8px' }}>
          The language used for the generated documents (titles, headings, body text).
        </p>
        <SelectField
          value={data.language}
          onChange={v => { updateField('language', v); touch('lang'); }}
          options={LANGUAGE_OPTIONS}
          placeholder="Select language…"
        />
        {touched.lang && !data.language && (
          <p style={errorStyle}>Language is required.</p>
        )}
      </div>

      {/* ── Units of Measurement ── */}
      <div data-wizard-field="units">
        <label style={labelStyle}>Units of Measurement</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {UNIT_SYSTEM_CARDS.map(card => {
            const isOn = data.units === card.value;
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => { updateField('units', card.value); touch('units'); }}
                style={{
                  padding: '18px 12px',
                  borderRadius: '14px',
                  border: isOn ? '1px solid #ff6b35' : '1px solid var(--rover-glass-border)',
                  background: isOn ? 'rgba(255, 107, 53, 0.12)' : 'var(--rover-glass)',
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.18s',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ fontSize: '24px', marginBottom: '8px' }}>{card.icon}</div>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  marginBottom: '4px',
                  color: isOn ? '#ff6b35' : 'var(--rover-text)',
                }}>
                  {card.label}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--rover-text-secondary)' }}>
                  {card.desc}
                </div>
              </button>
            );
          })}
        </div>
        {touched.units && !data.units && (
          <p style={errorStyle}>Units of measurement is required.</p>
        )}
      </div>

      {/* ── Target Completion Date ── */}
      <div>
        <label style={labelStyle}>
          Target Completion Date
          <OptionalBadge />
        </label>
        <input
          type="date"
          value={data.targetCompletionDate}
          onChange={e => updateField('targetCompletionDate', e.target.value)}
          style={{
            ...inputStyle,
            maxWidth: '260px',
            colorScheme: 'dark',
          }}
        />
      </div>

      {/* ── Special Requirements / Notes ── */}
      <div>
        <label style={labelStyle}>
          Special Requirements / Notes
          <OptionalBadge />
        </label>
        <textarea
          value={data.specialRequirements}
          onChange={e => updateField('specialRequirements', e.target.value)}
          onFocus={() => setNotesF(true)}
          onBlur={() => setNotesF(false)}
          placeholder="Any additional requirements, constraints, or client-specific notes…"
          rows={5}
          style={{
            ...inputStyle,
            resize: 'vertical',
            minHeight: '120px',
            ...(notesF ? focusStyle : {}),
          }}
        />
      </div>

    </div>
  );
};

export default Step7_DeliverablesStandards;
