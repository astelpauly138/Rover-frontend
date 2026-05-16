import React from 'react';
import { ShieldOff, ShieldCheck, Shield, Check } from 'lucide-react';
import type {
  ProjectWizardData,
  SafetyClassification,
  SILTarget,
  SafetyStandard,
  HazardousZone,
} from '../../../types/project-studio';

interface StepProps {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
}

function toggleArrayItem<T>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
}

// ── Styles ─────────────────────────────────────────────────────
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

const yesNoBtn = (active: boolean): React.CSSProperties => ({
  padding: '9px 28px',
  borderRadius: '10px',
  border: active ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: active ? '#ff6b35' : 'var(--rover-glass)',
  color: active ? '#fff' : 'var(--rover-text-secondary)',
  cursor: 'pointer',
  fontSize: '13px',
  fontWeight: 600,
  transition: 'all 0.15s',
});

const checkboxBox = (selected: boolean): React.CSSProperties => ({
  width: '18px',
  height: '18px',
  borderRadius: '5px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? '#ff6b35' : 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  transition: 'all 0.15s',
});

const checkItemStyle = (selected: boolean): React.CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '10px 14px',
  borderRadius: '10px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? 'rgba(255, 107, 53, 0.08)' : 'var(--rover-glass)',
  cursor: 'pointer',
  transition: 'all 0.15s',
  color: selected ? 'var(--rover-text)' : 'var(--rover-text-secondary)',
  fontSize: '13px',
  backdropFilter: 'blur(12px)',
});

// Safety classification cards
const safetyCardStyle = (selected: boolean): React.CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  padding: '24px 16px',
  borderRadius: '14px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? 'rgba(255, 107, 53, 0.1)' : 'var(--rover-glass)',
  cursor: 'pointer',
  transition: 'all 0.15s',
  color: selected ? '#ff6b35' : 'var(--rover-text-secondary)',
  textAlign: 'center',
  backdropFilter: 'blur(12px)',
});

const silCardStyle = (selected: boolean): React.CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '16px 24px',
  borderRadius: '12px',
  border: selected ? '1.5px solid #ff6b35' : '1px solid var(--rover-glass-border)',
  background: selected ? 'rgba(255, 107, 53, 0.1)' : 'var(--rover-glass)',
  cursor: 'pointer',
  transition: 'all 0.15s',
  color: selected ? '#ff6b35' : 'var(--rover-text-secondary)',
  backdropFilter: 'blur(12px)',
});

// ── Data ───────────────────────────────────────────────────────
const SAFETY_CLASSES: {
  value: SafetyClassification;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'standard',
    label: 'Standard',
    subtitle: 'Non-safety',
    icon: <ShieldOff size={28} />,
  },
  {
    value: 'sis_sil',
    label: 'Safety Instrumented System',
    subtitle: 'SIS / SIL',
    icon: <ShieldCheck size={28} />,
  },
  {
    value: 'both',
    label: 'Both',
    subtitle: 'Standard + SIS',
    icon: <Shield size={28} />,
  },
];

const SIL_TARGETS: { value: SILTarget; label: string; desc: string }[] = [
  { value: 'sil1', label: 'SIL 1', desc: '10⁻¹ – 10⁻²' },
  { value: 'sil2', label: 'SIL 2', desc: '10⁻² – 10⁻³' },
  { value: 'sil3', label: 'SIL 3', desc: '10⁻³ – 10⁻⁴' },
];

const SAFETY_STANDARDS: { value: SafetyStandard; label: string }[] = [
  { value: 'iec_61511', label: 'IEC 61511 — Functional Safety for Process Industry' },
  { value: 'iec_61508', label: 'IEC 61508 — Functional Safety General Standard' },
  { value: 'iso_13849', label: 'ISO 13849 — Safety of Machinery' },
  { value: 'en_62061', label: 'EN 62061 — Safety of Machinery (SIL)' },
  { value: 'other',    label: 'Other' },
];

const HAZ_ZONES: { value: HazardousZone; label: string }[] = [
  { value: 'zone_0',      label: 'Zone 0' },
  { value: 'zone_1',      label: 'Zone 1' },
  { value: 'zone_2',      label: 'Zone 2 (Gas)' },
  { value: 'zone_20',     label: 'Zone 20' },
  { value: 'zone_21',     label: 'Zone 21' },
  { value: 'zone_22',     label: 'Zone 22 (Dust)' },
  { value: 'class_i_div_1', label: 'Class I Div 1' },
  { value: 'class_i_div_2', label: 'Class I Div 2' },
  { value: 'nec_cec',    label: 'NEC / CEC Areas' },
];

// ── Reusable: Yes/No row ───────────────────────────────────────
const YesNo: React.FC<{
  label: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
  optional?: boolean;
}> = ({ label, value, onChange, optional }) => (
  <div>
    <label style={{ ...labelStyle, display: 'flex', alignItems: 'center' }}>
      {label}
      {optional && (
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
        }}>Optional</span>
      )}
    </label>
    <div style={{ display: 'flex', gap: '10px' }}>
      <button type="button" onClick={() => onChange(true)} style={yesNoBtn(value === true)}>Yes</button>
      <button type="button" onClick={() => onChange(false)} style={yesNoBtn(value === false)}>No</button>
    </div>
  </div>
);

// ── Divider ────────────────────────────────────────────────────
const Divider = () => (
  <div style={{ height: '1px', background: 'var(--rover-glass-border)', borderRadius: '1px' }} />
);

// ── Step Component ─────────────────────────────────────────────
const Step4_SafetyHazardous: React.FC<StepProps> = ({ data, updateField }) => {
  const showSIL = data.safetyClassification === 'sis_sil' || data.safetyClassification === 'both';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

      {/* ── 1. Safety Classification ───────────────────────── */}
      <div data-wizard-field="safetyClassification">
        <p style={sectionTitleStyle}>Safety Classification</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {SAFETY_CLASSES.map(sc => (
            <div
              key={sc.value}
              style={safetyCardStyle(data.safetyClassification === sc.value)}
              onClick={() => updateField('safetyClassification', sc.value)}
            >
              <span>{sc.icon}</span>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: data.safetyClassification === sc.value ? '#ff6b35' : 'var(--rover-text)' }}>
                  {sc.label}
                </div>
                <div style={{ fontSize: '11px', marginTop: '2px', color: 'var(--rover-text-secondary)' }}>
                  {sc.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 2. SIL Target (conditional) ────────────────────── */}
      {showSIL && (
        <>
          <Divider />
          <div>
            <p style={sectionTitleStyle}>SIL Target</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              {SIL_TARGETS.map(sil => (
                <div
                  key={sil.value}
                  style={silCardStyle(data.silTarget === sil.value)}
                  onClick={() => updateField('silTarget', sil.value)}
                >
                  <div style={{ fontSize: '15px', fontWeight: 700 }}>{sil.label}</div>
                  <div style={{ fontSize: '11px', marginTop: '4px', color: 'var(--rover-text-secondary)', fontFamily: 'monospace' }}>
                    {sil.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── 3. Safety Standards (conditional) ─────────────── */}
      {showSIL && (
        <div>
          <p style={sectionTitleStyle}>Safety Standards</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {SAFETY_STANDARDS.map(std => {
              const sel = data.safetyStandards.includes(std.value);
              return (
                <div
                  key={std.value}
                  style={checkItemStyle(sel)}
                  onClick={() => updateField('safetyStandards', toggleArrayItem(data.safetyStandards, std.value))}
                >
                  <div style={checkboxBox(sel)}>
                    {sel && <Check size={11} color="#fff" strokeWidth={3} />}
                  </div>
                  <span>{std.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Divider />

      {/* ── 4. Hazardous Area Present ──────────────────────── */}
      <div data-wizard-field="hazardousAreaPresent">
        <YesNo
          label="Hazardous Area Present"
          value={data.hazardousAreaPresent}
          onChange={v => updateField('hazardousAreaPresent', v)}
        />
      </div>

      {/* ── 5a. Field Devices (conditional) ─── */}
      {data.hazardousAreaPresent === true && (
        <div>
          <p style={sectionTitleStyle}>Field Devices</p>
          <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '-6px 0 10px' }}>
            Where in the field will sensors / actuators / instruments be installed?
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {HAZ_ZONES.map(z => (
              <div
                key={z.value}
                style={pillStyle((data.hazardousZonesField ?? []).includes(z.value))}
                onClick={() => updateField(
                  'hazardousZonesField',
                  toggleArrayItem(data.hazardousZonesField ?? [], z.value)
                )}
              >
                {z.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 5b. Hazardous Zones — Control Panel / System (conditional) ─── */}
      {data.hazardousAreaPresent === true && (
        <div>
          <p style={sectionTitleStyle}>Control Panel / Control System</p>
          <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '-6px 0 10px' }}>
            Where will the control panel / DCS / PLC cabinets be located?
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {HAZ_ZONES.map(z => (
              <div
                key={z.value}
                style={pillStyle((data.hazardousZonesControl ?? []).includes(z.value))}
                onClick={() => updateField(
                  'hazardousZonesControl',
                  toggleArrayItem(data.hazardousZonesControl ?? [], z.value)
                )}
              >
                {z.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 5c. Intrinsic-Safety Barrier Availability (conditional) ─── */}
      {data.hazardousAreaPresent === true && (
        <div>
          <YesNo
            label="Intrinsic-Safety Barriers Available?"
            value={data.isBarrierAvailable}
            onChange={v => updateField('isBarrierAvailable', v)}
          />
          {data.isBarrierAvailable === false && (
            <div
              style={{
                marginTop: 10,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'rgba(255,107,53,0.08)',
                border: '1px solid rgba(255,107,53,0.25)',
                fontSize: 12,
                color: 'var(--rover-text-secondary)',
              }}
            >
              <strong style={{ color: '#ff6b35' }}>Intrinsically-safe terminals will be specified.</strong>{' '}
              The system will use IS terminals with built-in barriers throughout the I/O design.
            </div>
          )}
        </div>
      )}

      {/* ── 6. ATEX/IECEx (conditional) ────────────────────── */}
      {data.hazardousAreaPresent === true && (
        <YesNo
          label="ATEX / IECEx Compliance Required"
          value={data.atexRequired}
          onChange={v => updateField('atexRequired', v)}
        />
      )}

      <Divider />

      {/* ── 7. ESD Required ────────────────────────────────── */}
      <div data-wizard-field="esdRequired">
        <YesNo
          label="Emergency Shutdown (ESD) Required"
          value={data.esdRequired}
          onChange={v => updateField('esdRequired', v)}
        />
      </div>

    </div>
  );
};

export default Step4_SafetyHazardous;
