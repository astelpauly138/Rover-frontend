import React, { useState } from 'react';
import type {
  ProjectWizardData,
  HazopStatus,
  TrainingType,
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
  const active: React.CSSProperties = { background: '#ff6b35', borderColor: '#ff6b35', color: '#fff' };
  const inactive: React.CSSProperties = { background: 'var(--rover-glass)', color: 'var(--rover-text-secondary)' };
  return (
    <div style={{ display: 'flex' }}>
      <button type="button" onClick={() => onChange(true)}
        style={{ ...base, borderRadius: '10px 0 0 10px', borderRight: 'none', ...(value === true ? active : inactive) }}>
        Yes
      </button>
      <button type="button" onClick={() => onChange(false)}
        style={{ ...base, borderRadius: '0 10px 10px 0', ...(value === false ? active : inactive) }}>
        No
      </button>
    </div>
  );
};

// ─── Toggle row helper ────────────────────────────────────────────────────────

interface ToggleRowProps {
  label: string;
  hint?: string;
  value: boolean | null;
  onChange: (v: boolean) => void;
  required?: boolean;
  touched?: boolean;
  optional?: boolean;
}
const ToggleRow: React.FC<ToggleRowProps> = ({
  label, hint, value, onChange, required, touched, optional,
}) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 0',
    borderBottom: '1px solid var(--rover-glass-border)',
  }}>
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ color: 'var(--rover-text)', fontSize: '13px', fontWeight: 500 }}>{label}</span>
        {optional && <OptionalBadge />}
      </div>
      {hint && (
        <p style={{ margin: '3px 0 0', fontSize: '11px', color: 'var(--rover-text-secondary)' }}>{hint}</p>
      )}
      {required && touched && value === null && (
        <p style={{ ...errorStyle, margin: '4px 0 0' }}>This field is required.</p>
      )}
    </div>
    <YesNoToggle value={value} onChange={onChange} />
  </div>
);

// ─── HAZOP status 3-card ──────────────────────────────────────────────────────

const HAZOP_CARDS: { value: HazopStatus; label: string; icon: string; desc: string }[] = [
  { value: 'already_done', label: 'Already Done', icon: '✅', desc: 'HAZOP completed prior to this project' },
  { value: 'to_be_done', label: 'To Be Done', icon: '📋', desc: 'HAZOP is in scope of this engagement' },
  { value: 'not_required', label: 'Not Required', icon: '➖', desc: 'Not applicable to this project' },
];

// ─── Training type checkboxes ─────────────────────────────────────────────────

const TRAINING_OPTIONS: { value: TrainingType; label: string; hint: string }[] = [
  {
    value: 'operator',
    label: 'Operator Training',
    hint: 'Day-to-day SCADA/HMI operation, alarm acknowledgement, normal start-up & shutdown procedures.',
  },
  {
    value: 'maintenance',
    label: 'Maintenance Training',
    hint: 'Troubleshooting, diagnostics, replacing field instruments and PLC modules, backup & restore.',
  },
];

// ─── Main component ───────────────────────────────────────────────────────────

const Step6_TestingCommissioning: React.FC<StepProps> = ({ data, updateField }) => {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [fatLocFocused, setFatLocFocused] = useState(false);

  const touch = (field: string) => setTouched(prev => ({ ...prev, [field]: true }));

  const toggleTraining = (t: TrainingType) => {
    const cur = data.trainingTypes;
    if (cur.includes(t)) updateField('trainingTypes', cur.filter(x => x !== t));
    else updateField('trainingTypes', [...cur, t]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* ── Acceptance Tests block ── */}
      <div style={glassCard}>
        <p style={sectionTitleStyle}>Acceptance Tests</p>

        {/* FAT */}
        <div data-wizard-field="fatRequired">
          <ToggleRow
            label="Factory Acceptance Test (FAT) Required"
            value={data.fatRequired}
            onChange={v => { updateField('fatRequired', v); touch('fat'); }}
            required
            touched={touched.fat}
          />
        </div>
        {data.fatRequired === true && (
          <div style={{ padding: '14px 0 0' }}>
            <label style={labelStyle}>
              FAT Location
              <OptionalBadge />
            </label>
            <input
              type="text"
              value={data.fatLocation}
              onChange={e => updateField('fatLocation', e.target.value)}
              onFocus={() => setFatLocFocused(true)}
              onBlur={() => setFatLocFocused(false)}
              placeholder="e.g. Vendor workshop, Client facility, Our workshop"
              style={{ ...inputStyle, ...(fatLocFocused ? focusStyle : {}) }}
            />
          </div>
        )}

        {/* SAT */}
        <div data-wizard-field="satRequired">
          <ToggleRow
            label="Site Acceptance Test (SAT) Required"
            value={data.satRequired}
            onChange={v => { updateField('satRequired', v); touch('sat'); }}
            required
            touched={touched.sat}
          />
        </div>

        {/* Loop checks */}
        <ToggleRow
          label="Pre-commissioning Loop Checks Required"
          value={data.loopChecks}
          onChange={v => { updateField('loopChecks', v); touch('loops'); }}
          required
          touched={touched.loops}
        />

        {/* Commissioning checklist — last row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', paddingTop: '14px', gap: 16 }}>
          <div>
            <span style={{ color: 'var(--rover-text)', fontSize: '13px', fontWeight: 500 }}>
              Commissioning Checklist (Reference)
            </span>
            <p style={{ margin: '3px 0 0', fontSize: '11px', color: 'var(--rover-text-secondary)', maxWidth: 480 }}>
              Generates a step-by-step commissioning checklist that the end-user / consultant can use
              as reference to verify the system integrator (or contractor) has correctly handed over
              the system.
            </p>
          </div>
          <YesNoToggle
            value={data.commissioningChecklistRequired}
            onChange={v => updateField('commissioningChecklistRequired', v)}
          />
        </div>
      </div>

      {/* ── Optional testing toggles ── */}
      <div style={glassCard}>
        <p style={sectionTitleStyle}>Additional Testing</p>
        <ToggleRow
          label="Performance Testing / Load Testing"
          value={data.performanceTesting}
          onChange={v => updateField('performanceTesting', v)}
          optional
        />
      </div>

      {/* ── Method of Statement & Risk Assessment (split documents) ── */}
      <div style={glassCard}>
        <p style={sectionTitleStyle}>Method of Statement &amp; Risk Assessment</p>
        <div data-wizard-field="methodOfStatementRequired">
          <ToggleRow
            label="Method of Statement Document Required"
            value={data.methodOfStatementRequired}
            onChange={v => updateField('methodOfStatementRequired', v)}
          />
        </div>
        <div style={{ paddingTop: 14 }} data-wizard-field="riskAssessmentRequired">
          <ToggleRow
            label="Risk Assessment Document Required"
            value={data.riskAssessmentRequired}
            onChange={v => updateField('riskAssessmentRequired', v)}
          />
        </div>
      </div>

      {/* ── O&M Manual ── */}
      <div data-wizard-field="omManualRequired" style={{ ...glassCard, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <span style={{ color: 'var(--rover-text)', fontSize: '13px', fontWeight: 500 }}>
            Operation &amp; Maintenance Manual Required
          </span>
          {touched.omm && data.omManualRequired === null && (
            <p style={{ ...errorStyle, margin: '4px 0 0' }}>This field is required.</p>
          )}
        </div>
        <YesNoToggle
          value={data.omManualRequired}
          onChange={v => { updateField('omManualRequired', v); touch('omm'); }}
        />
      </div>

      {/* ── Training ── */}
      <div style={glassCard}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div>
            <label style={{ ...labelStyle, marginBottom: 0 }}>
              Training Required
              <OptionalBadge />
            </label>
          </div>
          <YesNoToggle
            value={data.trainingRequired}
            onChange={v => updateField('trainingRequired', v)}
          />
        </div>

        {data.trainingRequired === true && (
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--rover-glass-border)' }}>
            <label style={labelStyle}>Training Types</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {TRAINING_OPTIONS.map(opt => {
                const enabled = data.trainingTypes.includes(opt.value);
                return (
                  <ToggleRow
                    key={opt.value}
                    label={opt.label}
                    hint={opt.hint}
                    value={enabled}
                    onChange={(v) => {
                      if (v) {
                        if (!enabled) updateField('trainingTypes', [...data.trainingTypes, opt.value]);
                      } else {
                        updateField('trainingTypes', data.trainingTypes.filter((x) => x !== opt.value));
                      }
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default Step6_TestingCommissioning;
