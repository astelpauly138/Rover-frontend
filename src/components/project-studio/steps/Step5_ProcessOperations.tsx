import React, { useState } from 'react';
import type {
  ProjectWizardData,
  OperatingMode,
  AlarmStandard,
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

// ─── Small reusable atoms ─────────────────────────────────────────────────────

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

interface YesNoToggleProps {
  value: boolean | null;
  onChange: (v: boolean) => void;
}
const YesNoToggle: React.FC<YesNoToggleProps> = ({ value, onChange }) => {
  const base: React.CSSProperties = {
    padding: '8px 22px',
    fontSize: '13px',
    fontWeight: 600,
    border: '1px solid var(--rover-glass-border)',
    cursor: 'pointer',
    transition: 'all 0.18s',
    outline: 'none',
    fontFamily: 'inherit',
  };
  const active: React.CSSProperties = {
    background: '#ff6b35',
    borderColor: '#ff6b35',
    color: '#fff',
  };
  const inactive: React.CSSProperties = {
    background: 'var(--rover-glass)',
    color: 'var(--rover-text-secondary)',
  };
  return (
    <div style={{ display: 'flex' }}>
      <button
        type="button"
        onClick={() => onChange(true)}
        style={{
          ...base,
          borderRadius: '10px 0 0 10px',
          borderRight: 'none',
          ...(value === true ? active : inactive),
        }}
      >
        Yes
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        style={{
          ...base,
          borderRadius: '0 10px 10px 0',
          ...(value === false ? active : inactive),
        }}
      >
        No
      </button>
    </div>
  );
};

// ─── Operating Modes multi-select pills ──────────────────────────────────────

const OPERATING_MODE_OPTIONS: { value: OperatingMode; label: string; hint: string }[] = [
  { value: 'auto',      label: 'Auto',      hint: 'Plant runs autonomously following the control logic; operator only monitors.' },
  { value: 'manual',    label: 'Manual',    hint: 'All commands issued by operator; control logic only protects against interlocks.' },
  { value: 'semi_auto', label: 'Semi-Auto', hint: 'Mix of automatic sequences and manual operator confirmation at key steps.' },
];

const CONTROL_MODE_OPTIONS: { value: 'remote' | 'local'; label: string; hint: string }[] = [
  { value: 'remote', label: 'Remote', hint: 'Commands issued from a central control room / SCADA HMI located away from the equipment.' },
  { value: 'local',  label: 'Local',  hint: 'Commands issued from a local control panel mounted at the equipment.' },
];

interface PillMultiSelectProps<T extends string> {
  options: { value: T; label: string }[];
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
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Alarm Standard single-select ────────────────────────────────────────────

const ALARM_STANDARD_OPTIONS: { value: AlarmStandard; label: string }[] = [
  { value: 'eemua_191',    label: 'EEMUA 191' },
  { value: 'isa_18_2',     label: 'ISA-18.2' },
  { value: 'site_specific', label: 'Site-Specific' },
];

// ─── Toggle row (checkbox-style) ─────────────────────────────────────────────

interface ToggleRowProps {
  label: string;
  hint?: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
}
const ToggleRow: React.FC<ToggleRowProps> = ({ label, hint, value, onChange }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '12px 14px',
      borderRadius: '10px',
      background: 'var(--rover-surface)',
      border: '1px solid var(--rover-glass-border)',
      gap: '12px',
    }}
  >
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--rover-text)' }}>{label}</div>
      {hint && (
        <div style={{ fontSize: '11px', color: 'var(--rover-text-secondary)', marginTop: '2px' }}>{hint}</div>
      )}
    </div>
    <div
      onClick={() => onChange(value !== true)}
      style={{
        width: '36px',
        height: '20px',
        borderRadius: '999px',
        background: value === true ? '#ff6b35' : 'var(--rover-glass-border)',
        position: 'relative',
        cursor: 'pointer',
        transition: 'background 0.2s',
        flexShrink: 0,
        border: '1px solid rgba(255,255,255,0.1)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '2px',
          left: value === true ? '17px' : '2px',
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          background: '#fff',
          transition: 'left 0.2s',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
        }}
      />
    </div>
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────

const Step5_ProcessOperations: React.FC<StepProps> = ({ data, updateField }) => {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const touch = (field: string) => setTouched(prev => ({ ...prev, [field]: true }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* ── 1. Operating Mode (single-select) ── */}
      <div data-wizard-field="operatingModes">
        <label style={labelStyle}>Primary Operating Mode</label>
        <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '-6px 0 12px' }}>
          The dominant control mode for this project. Choose one.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {OPERATING_MODE_OPTIONS.map((opt) => {
            const selected = data.operatingModes.length > 0 && data.operatingModes[0] === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => { updateField('operatingModes', [opt.value]); touch('modes'); }}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
                  background: selected ? 'rgba(255,107,53,0.10)' : 'var(--rover-glass)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: selected ? '#ff6b35' : 'var(--rover-text)', marginBottom: 4 }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: 11, color: 'var(--rover-text-secondary)', lineHeight: 1.4 }}>
                  {opt.hint}
                </div>
              </button>
            );
          })}
        </div>
        {touched.modes && data.operatingModes.length === 0 && (
          <p style={errorStyle}>Select an operating mode.</p>
        )}
      </div>

      {/* ── 1b. Control Mode (single-select: Remote / Local) ── */}
      <div data-wizard-field="controlMode">
        <label style={labelStyle}>Control Mode</label>
        <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '-6px 0 12px' }}>
          Where the operator issues commands from.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          {CONTROL_MODE_OPTIONS.map((opt) => {
            const selected = data.controlMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField('controlMode', opt.value)}
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
                  background: selected ? 'rgba(255,107,53,0.10)' : 'var(--rover-glass)',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: selected ? '#ff6b35' : 'var(--rover-text)', marginBottom: 4 }}>
                  {opt.label}
                </div>
                <div style={{ fontSize: 11, color: 'var(--rover-text-secondary)', lineHeight: 1.4 }}>
                  {opt.hint}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 2. Interlocks & Permissives ── */}
      <div style={glassCard}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div>
            <label style={{ ...labelStyle, marginBottom: 0 }}>
              Interlocks &amp; Permissives
              <OptionalBadge />
            </label>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
              Does the process involve interlocks or permissives?
            </p>
          </div>
          <YesNoToggle
            value={data.interlocksRequired}
            onChange={v => updateField('interlocksRequired', v)}
          />
        </div>
        {data.interlocksRequired === true && (
          <div style={{ marginTop: '16px' }}>
            <label style={labelStyle}>Describe Key Interlocks</label>
            <textarea
              value={data.interlocksDescription}
              onChange={e => updateField('interlocksDescription', e.target.value)}
              onFocus={() => setFocusedField('interlocks')}
              onBlur={() => setFocusedField(null)}
              placeholder="e.g. High-high level trip on tank T-101 shuts feed pump P-101…"
              rows={3}
              style={{
                ...inputStyle,
                resize: 'vertical',
                minHeight: '90px',
                ...(focusedField === 'interlocks' ? focusStyle : {}),
              }}
            />
          </div>
        )}
      </div>

      {/* ── 3. Alarm Management ── */}
      <div style={glassCard}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Alarm Management Required</label>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
              Is a structured alarm management system required?
            </p>
          </div>
          <YesNoToggle
            value={data.alarmManagement}
            onChange={v => { updateField('alarmManagement', v); touch('alarm'); }}
          />
        </div>
        {touched.alarm && data.alarmManagement === null && (
          <p style={{ ...errorStyle, marginTop: 0 }}>This field is required.</p>
        )}

        {data.alarmManagement === true && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* AI-generated alarms note */}
            <div style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(168,85,247,0.08)',
              border: '1px solid rgba(168,85,247,0.25)',
              fontSize: 12,
              color: 'var(--rover-text-secondary)',
              lineHeight: 1.55,
            }}>
              <strong style={{ color: '#a855f7' }}>AI-generated alarm list:</strong>{' '}
              When you generate the Alarm &amp; Event List document, the AI will produce a device-wise
              alarm table based on the field instruments and uploaded documents — including thresholds
              (e.g. high/high-high temperature trip points), priority, and acknowledge/reset behaviour.
              You can edit and regenerate as needed.
            </div>

            {/* Inline alarm options — process warnings & SMS notifications */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <ToggleRow
                label="Include Process Warnings"
                hint="Pre-alarm advisories that warn the operator before a true alarm trips (e.g. temperature 5% before high-high trip)."
                value={data.warningsEnabled}
                onChange={v => updateField('warningsEnabled', v)}
              />
              <ToggleRow
                label="SMS Alarm Notifications"
                hint="Send critical alarms by SMS to the on-call engineer's phone in addition to the SCADA / HMI alarm banner."
                value={data.smsAlarms}
                onChange={v => updateField('smsAlarms', v)}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── 4. Trends & Historical Data ── */}
      <div style={{ ...glassCard, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <label style={{ ...labelStyle, marginBottom: 0 }}>
            Trends &amp; Historical Data
            <OptionalBadge />
          </label>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
            e.g. OSIsoft PI, Ignition Historian, WinCC Historian, Grafana
          </p>
        </div>
        <YesNoToggle
          value={data.trendsHistorian}
          onChange={v => updateField('trendsHistorian', v)}
        />
      </div>

    </div>
  );
};

export default Step5_ProcessOperations;
