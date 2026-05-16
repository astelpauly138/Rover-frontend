import React, { useState } from 'react';
import { Check, Plus, Trash2, Sparkles, Loader2 } from 'lucide-react';
import type {
  ProjectWizardData,
  PLCPlatform,
  SCADAPlatform,
  Protocol,
  FieldInstrumentRow,
  IOSignalType,
} from '../../../types/project-studio';
import { vendors as ALL_VENDORS } from '../../../data/vendors';
import { loadVendorStatus, isVendorActive } from '../../../lib/vendorStatus';
import { lookupInstrumentModel, INSTRUMENT_BRANDS } from '../../../lib/instrumentLookup';
import { pushSuggestion } from '../../../lib/notifications';

interface StepProps {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
}

function toggleArrayItem<T>(arr: T[], item: T): T[] {
  return arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];
}

// ── Style helpers ──────────────────────────────────────────────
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

const inputStyle: React.CSSProperties = {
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

const inputFocusStyle: React.CSSProperties = {
  borderColor: '#ff6b35',
  boxShadow: '0 0 0 3px rgba(255, 107, 53, 0.15)',
};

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

// ── Data — keyed by vendor.id so we filter by active inventory vendors ───────
const PLC_BY_VENDOR: Record<string, { value: PLCPlatform; label: string }> = {
  siemens         : { value: 'siemens_tia',           label: 'Siemens (TIA Portal / S7)' },
  'allen-bradley' : { value: 'rockwell_studio5000',   label: 'Rockwell (Studio 5000)' },
  schneider       : { value: 'schneider_ecostruxure', label: 'Schneider (EcoStruxure)' },
  abb             : { value: 'abb_automation_builder',label: 'ABB (Automation Builder)' },
  mitsubishi      : { value: 'mitsubishi_gx_works',   label: 'Mitsubishi (GX Works)' },
  omron           : { value: 'omron_sysmac',          label: 'Omron (Sysmac)' },
  beckhoff        : { value: 'beckhoff_twincat',      label: 'Beckhoff (TwinCAT)' },
};

const SCADA_BY_VENDOR: Record<string, { value: SCADAPlatform; label: string }> = {
  siemens         : { value: 'siemens_wincc',     label: 'Siemens WinCC' },
  'allen-bradley' : { value: 'factorytalk_view',  label: 'FactoryTalk View' },
  beckhoff        : { value: 'other',             label: 'Beckhoff TwinCAT HMI' },
};

// Famous protocols only — including EtherCAT
const PROTOCOLS: { value: Protocol; label: string }[] = [
  { value: 'profinet',   label: 'PROFINET' },
  { value: 'ethernet_ip',label: 'EtherNet/IP' },
  { value: 'ethercat',   label: 'EtherCAT' },
  { value: 'modbus_tcp', label: 'Modbus TCP' },
  { value: 'modbus_rtu', label: 'Modbus RTU' },
  { value: 'profibus',   label: 'PROFIBUS' },
  { value: 'opc_ua',     label: 'OPC UA' },
  { value: 'mqtt',       label: 'MQTT' },
  { value: 'iec_61850',  label: 'IEC 61850' },
];

const IO_TYPES: IOSignalType[] = ['AI', 'AO', 'DI', 'DO', 'COMM'];

const VOLTAGE_CURRENT_OPTIONS = [
  '4-20 mA / 24 VDC',
  '0-10 V / 24 VDC',
  '24 VDC',
  '110 VAC',
  '220 VAC',
  '415 VAC 3-phase',
  'PT100 RTD',
  'Thermocouple Type K',
  'Pulse / Frequency',
  'Other',
];

const COMM_OPTIONS = [
  'Hard-wired',
  'HART',
  'Foundation Fieldbus',
  'PROFIBUS PA',
  'PROFIBUS DP',
  'PROFINET',
  'EtherNet/IP',
  'EtherCAT',
  'Modbus RTU',
  'Modbus TCP',
  'IO-Link',
  'OPC UA',
  'Other',
];

/** Returns active-vendor PLC platforms; falls back to all when none active. */
function getActivePLCPlatforms() {
  const status = loadVendorStatus();
  const list = ALL_VENDORS
    .filter((v) => isVendorActive(v.id, status) && PLC_BY_VENDOR[v.id])
    .map((v) => PLC_BY_VENDOR[v.id]);
  // Always offer Codesys + Other as platform choices not tied to a specific vendor
  return [...list,
    { value: 'codesys' as PLCPlatform, label: 'CODESYS-based' },
    { value: 'other'   as PLCPlatform, label: 'Other' },
  ];
}

function getActiveSCADAPlatforms() {
  const status = loadVendorStatus();
  const list = ALL_VENDORS
    .filter((v) => isVendorActive(v.id, status) && SCADA_BY_VENDOR[v.id])
    .map((v) => SCADA_BY_VENDOR[v.id]);
  return [...list,
    { value: 'ignition'             as SCADAPlatform, label: 'Ignition' },
    { value: 'aveva_system_platform' as SCADAPlatform, label: 'AVEVA System Platform' },
    { value: 'other'                as SCADAPlatform, label: 'Other' },
    { value: 'none'                 as SCADAPlatform, label: 'None / Local HMI' },
  ];
}

function newInstrumentRow(): FieldInstrumentRow {
  return {
    id          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    modelNumber : '',
    brand       : '',
    ioType      : '',
    rating      : '',
    comm        : '',
    quantity    : 1,
  };
}

/** Migrate legacy rows (with `device`/`deviceType`) to the new schema. */
function migrateRow(r: FieldInstrumentRow): FieldInstrumentRow {
  return {
    ...r,
    modelNumber: r.modelNumber || r.device || '',
    brand      : r.brand       || r.deviceType || '',
  };
}

// ── PLCSearchList — only shows platforms from ACTIVE vendors ─────────────────
const PLCSearchList: React.FC<{
  selected: PLCPlatform[];
  onToggle: (v: PLCPlatform) => void;
}> = ({ selected, onToggle }) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const platforms = getActivePLCPlatforms();
  const filtered = platforms.filter(p =>
    p.label.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <div>
      <input
        type="text"
        placeholder="Search PLC platforms…"
        value={query}
        onChange={e => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          ...inputStyle,
          width: '100%',
          marginBottom: '10px',
          ...(focused ? inputFocusStyle : {}),
        }}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {filtered.map(p => {
          const sel = selected.includes(p.value);
          return (
            <div
              key={p.value}
              style={checkItemStyle(sel)}
              onClick={() => onToggle(p.value)}
            >
              <div style={checkboxBox(sel)}>
                {sel && <Check size={11} color="#fff" strokeWidth={3} />}
              </div>
              <span>{p.label}</span>
            </div>
          );
        })}
      </div>
      <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', marginTop: 8 }}>
        Only shows platforms from active vendors in your inventory. Activate / deactivate vendors in <strong>Inventory → Vendors</strong>.
      </p>
    </div>
  );
};

// ── SCADATagList — only shows platforms from ACTIVE vendors ──────────────────
const SCADATagList: React.FC<{
  selected: SCADAPlatform[];
  onToggle: (v: SCADAPlatform) => void;
}> = ({ selected, onToggle }) => {
  const platforms = getActiveSCADAPlatforms();
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
      {platforms.map(p => (
        <div
          key={p.value}
          style={pillStyle(selected.includes(p.value))}
          onClick={() => onToggle(p.value)}
        >
          {p.label}
        </div>
      ))}
    </div>
  );
};

// ── Searchable dropdown — combo box that filters as you type ─────────────────
const SearchableSelect: React.FC<{
  value      : string;
  options    : string[];
  placeholder: string;
  onChange   : (v: string) => void;
}> = ({ value, options, placeholder, onChange }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const filtered = options.filter((o) => o.toLowerCase().includes(query.toLowerCase()));

  return (
    <div style={{ position: 'relative' }}>
      <input
        value={open ? query : value}
        onFocus={() => { setOpen(true); setQuery(''); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        style={{
          background: 'var(--rover-glass)',
          border: '1px solid var(--rover-glass-border)',
          borderRadius: '6px',
          padding: '6px 22px 6px 8px',
          color: 'var(--rover-text)',
          fontSize: '12px',
          width: '100%',
          outline: 'none',
          fontFamily: 'inherit',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 6px center',
        }}
      />
      {open && filtered.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 2px)', left: 0, right: 0,
            zIndex: 50,
            background: 'rgba(20,20,22,0.98)',
            border: '1px solid var(--rover-glass-border)',
            borderRadius: 6,
            maxHeight: 180, overflowY: 'auto',
            boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
          }}
        >
          {filtered.map((opt) => (
            <div
              key={opt}
              onMouseDown={(e) => { e.preventDefault(); onChange(opt); setOpen(false); }}
              style={{
                padding: '6px 10px',
                fontSize: 12,
                color: opt === value ? '#ff6b35' : 'var(--rover-text)',
                background: opt === value ? 'rgba(255,107,53,0.08)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ── FieldInstrumentTable — editable device list with searchable dropdowns ────
const FieldInstrumentTable: React.FC<{
  rows    : FieldInstrumentRow[];
  onChange: (rows: FieldInstrumentRow[]) => void;
}> = ({ rows: rawRows, onChange }) => {
  const rows = rawRows.map(migrateRow);
  const [lookupState, setLookupState] = useState<Record<string, 'idle' | 'looking' | 'done' | 'failed'>>({});

  const updateRow = (id: string, patch: Partial<FieldInstrumentRow>) =>
    onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const removeRow = (id: string) => onChange(rows.filter((r) => r.id !== id));
  const addRow    = () => onChange([...rows, newInstrumentRow()]);

  const runLookup = async (id: string, modelNumber: string) => {
    const trimmed = modelNumber.trim();
    if (!trimmed) return;
    setLookupState((s) => ({ ...s, [id]: 'looking' }));
    const result = await lookupInstrumentModel(trimmed);
    if (!result) {
      setLookupState((s) => ({ ...s, [id]: 'failed' }));
      pushSuggestion({
        id    : `lookup-fail-${id}`,
        title : `Couldn't auto-fill ${trimmed}`,
        detail: 'The AI couldn\'t identify this model number. Fill the brand, I/O type, voltage and comm fields manually.',
      });
      return;
    }
    // Only fill empty fields so we don't overwrite user edits
    const cur = rows.find((r) => r.id === id);
    if (cur) {
      const patch: Partial<FieldInstrumentRow> = {};
      if (!cur.brand)  patch.brand  = result.brand;
      if (!cur.ioType) patch.ioType = result.ioType;
      if (!cur.rating) patch.rating = result.rating;
      if (!cur.comm)   patch.comm   = result.comm;
      if (Object.keys(patch).length > 0) updateRow(id, patch);
    }
    setLookupState((s) => ({ ...s, [id]: 'done' }));
  };

  const inputCellStyle: React.CSSProperties = {
    background: 'var(--rover-glass)',
    border: '1px solid var(--rover-glass-border)',
    borderRadius: '6px',
    padding: '6px 8px',
    color: 'var(--rover-text)',
    fontSize: '12px',
    width: '100%',
    outline: 'none',
    fontFamily: 'inherit',
  };
  const thStyle: React.CSSProperties = {
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'var(--rover-text-tertiary)',
    textAlign: 'left',
    padding: '0 8px 8px',
  };

  return (
    <div>
      {rows.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 820 }}>
            <thead>
              <tr>
                <th style={thStyle}>Model #</th>
                <th style={thStyle}>Brand</th>
                <th style={{ ...thStyle, width: 90 }}>I/O Type</th>
                <th style={thStyle}>Voltage / Current</th>
                <th style={thStyle}>Comm Type</th>
                <th style={{ ...thStyle, width: 70 }}>Qty</th>
                <th style={{ ...thStyle, width: 32 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const status = lookupState[r.id] ?? 'idle';
                return (
                <tr key={r.id}>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <div style={{ position: 'relative' }}>
                      <input
                        style={{ ...inputCellStyle, paddingRight: 28 }}
                        value={r.modelNumber}
                        placeholder="e.g. SITRANS P310"
                        onChange={(e) => updateRow(r.id, { modelNumber: e.target.value })}
                        onBlur={(e) => {
                          // Auto-fill on blur when model entered and other fields empty
                          if (e.target.value.trim() && (!r.brand || !r.ioType || !r.rating || !r.comm)) {
                            runLookup(r.id, e.target.value);
                          }
                        }}
                        title="Type a model number, then tab/click away to auto-fill the other columns"
                      />
                      {/* Inline auto-suggest button */}
                      <button
                        type="button"
                        onClick={() => runLookup(r.id, r.modelNumber)}
                        disabled={!r.modelNumber.trim() || status === 'looking'}
                        title="Auto-suggest brand, I/O, voltage & comm from model number"
                        style={{
                          position: 'absolute', right: 4, top: '50%', transform: 'translateY(-50%)',
                          width: 20, height: 20, borderRadius: 5,
                          background: status === 'done' ? 'rgba(48,209,88,0.18)' : 'transparent',
                          color: status === 'looking' ? '#a855f7'
                                : status === 'done' ? '#30d158'
                                : status === 'failed' ? '#ff453a'
                                : 'var(--rover-text-tertiary)',
                          border: 'none', cursor: r.modelNumber.trim() ? 'pointer' : 'not-allowed',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          padding: 0,
                        }}
                      >
                        {status === 'looking'
                          ? <Loader2 size={11} className="animate-spin" />
                          : <Sparkles size={11} />}
                      </button>
                    </div>
                  </td>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <SearchableSelect
                      value={r.brand}
                      options={INSTRUMENT_BRANDS}
                      placeholder="Search brand…"
                      onChange={(v) => updateRow(r.id, { brand: v })}
                    />
                  </td>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <SearchableSelect
                      value={r.ioType}
                      options={IO_TYPES as unknown as string[]}
                      placeholder="—"
                      onChange={(v) => updateRow(r.id, { ioType: v as IOSignalType })}
                    />
                  </td>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <SearchableSelect
                      value={r.rating}
                      options={VOLTAGE_CURRENT_OPTIONS}
                      placeholder="Search…"
                      onChange={(v) => updateRow(r.id, { rating: v })}
                    />
                  </td>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <SearchableSelect
                      value={r.comm}
                      options={COMM_OPTIONS}
                      placeholder="Search…"
                      onChange={(v) => updateRow(r.id, { comm: v })}
                    />
                  </td>
                  <td style={{ padding: '4px 8px 4px 0' }}>
                    <input
                      type="number"
                      min={1}
                      className="rover-num"
                      style={inputCellStyle}
                      value={r.quantity}
                      onChange={(e) => updateRow(r.id, { quantity: Math.max(1, parseInt(e.target.value || '1', 10)) })}
                    />
                  </td>
                  <td style={{ padding: '4px 0' }}>
                    <button
                      type="button"
                      onClick={() => removeRow(r.id)}
                      title="Remove row"
                      style={{
                        width: 26, height: 26, borderRadius: 6,
                        background: 'rgba(255,69,58,0.1)',
                        color: '#ff453a',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      )}

      <button
        type="button"
        onClick={addRow}
        style={{
          marginTop: rows.length > 0 ? 12 : 0,
          padding: '8px 16px',
          borderRadius: 8,
          border: '1px dashed var(--rover-glass-border)',
          background: 'transparent',
          color: 'var(--rover-text-secondary)',
          fontSize: 12, fontWeight: 600,
          cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', gap: 6,
        }}
      >
        <Plus size={12} /> Add device
      </button>

      {rows.length === 0 && (
        <p style={{ fontSize: 11, color: 'var(--rover-text-tertiary)', margin: '8px 0 0' }}>
          <strong>Auto-Suggest:</strong> upload datasheets in Step 1 and the AI pre-populates this table.
          Or just paste a model number — the <Sparkles size={10} style={{ display:'inline', verticalAlign:'middle', color:'#a855f7' }} /> icon
          fills brand, I/O type, voltage / current, and comm automatically.
        </p>
      )}
    </div>
  );
};

// ── Step Component ─────────────────────────────────────────────
const Step3_SystemTechnology: React.FC<StepProps> = ({ data, updateField }) => {
  const [panelFocused, setPanelFocused] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '36px' }}>

      {/* ── 1. PLC Platform ────────────────────────────────── */}
      <div data-wizard-field="plcPlatforms">
        <p style={sectionTitleStyle}>Primary PLC Platform</p>
        <PLCSearchList
          selected={data.plcPlatforms}
          onToggle={v => updateField('plcPlatforms', toggleArrayItem(data.plcPlatforms, v))}
        />
      </div>

      {/* ── 2. SCADA/HMI ───────────────────────────────────── */}
      <div data-wizard-field="scadaPlatforms">
        <p style={sectionTitleStyle}>SCADA / HMI Platform</p>
        <SCADATagList
          selected={data.scadaPlatforms}
          onToggle={v => updateField('scadaPlatforms', toggleArrayItem(data.scadaPlatforms, v))}
        />
      </div>

      {/* ── 3. Communication Protocols ─────────────────────── */}
      <div data-wizard-field="communicationProtocols">
        <p style={sectionTitleStyle}>Communication Protocols</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {PROTOCOLS.map(p => (
            <div
              key={p.value}
              style={pillStyle(data.communicationProtocols.includes(p.value))}
              onClick={() => updateField('communicationProtocols', toggleArrayItem(data.communicationProtocols, p.value))}
            >
              {p.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── 4. Field Instruments — detailed table ──────────── */}
      <div data-wizard-field="fieldInstrumentList">
        <p style={sectionTitleStyle}>Field Instruments</p>
        <FieldInstrumentTable
          rows={data.fieldInstrumentList ?? []}
          onChange={(rows) => updateField('fieldInstrumentList', rows)}
        />
      </div>

      {/* ── 5. Control Panel Required ──────────────────────── */}
      <div data-wizard-field="controlPanelRequired">
        <label style={labelStyle}>Control Panel Required</label>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => updateField('controlPanelRequired', true)}
            style={yesNoBtn(data.controlPanelRequired === true)}
          >
            Yes
          </button>
          <button
            type="button"
            onClick={() => updateField('controlPanelRequired', false)}
            style={yesNoBtn(data.controlPanelRequired === false)}
          >
            No
          </button>
        </div>

        {/* Number of panels — shown only when Yes */}
        {data.controlPanelRequired === true && (
          <div style={{ marginTop: '16px', maxWidth: '240px' }}>
            <label style={{ ...labelStyle, marginBottom: '8px' }}>Number of Control Panels</label>
            <div className="rover-num-wrap">
              <input
                type="number"
                min={1}
                value={data.numberOfPanels === '' ? '' : data.numberOfPanels}
                onChange={e => updateField('numberOfPanels', e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                onFocus={() => setPanelFocused(true)}
                onBlur={() => setPanelFocused(false)}
                placeholder="e.g. 3"
                style={{
                  ...inputStyle,
                  width: '100%',
                  paddingRight: 36,
                  ...(panelFocused ? inputFocusStyle : {}),
                }}
              />
              <div className="rover-num-btns">
                <button
                  type="button"
                  className="rover-num-btn"
                  tabIndex={-1}
                  onClick={() => {
                    const cur = typeof data.numberOfPanels === 'number' ? data.numberOfPanels : 0;
                    updateField('numberOfPanels', cur + 1);
                  }}
                >
                  <svg width="8" height="6" viewBox="0 0 10 6" fill="none">
                    <path d="M1 5l4-4 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="rover-num-btn"
                  tabIndex={-1}
                  onClick={() => {
                    const cur = typeof data.numberOfPanels === 'number' ? data.numberOfPanels : 0;
                    updateField('numberOfPanels', Math.max(1, cur - 1));
                  }}
                >
                  <svg width="8" height="6" viewBox="0 0 10 6" fill="none">
                    <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default Step3_SystemTechnology;
