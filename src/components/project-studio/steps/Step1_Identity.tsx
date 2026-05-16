import React, { useRef, useState } from 'react';
import { Upload, FileText, X, Loader2, Check } from 'lucide-react';
import type { ProjectReferenceFile, ProjectWizardData } from '../../../types/project-studio';
import { extractTextFromFile, formatBytes, fileTypeBadge } from '../../../lib/fileExtraction';

interface StepProps {
  data: ProjectWizardData;
  updateField: (field: keyof ProjectWizardData, value: any) => void;
}

const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Argentina', 'Armenia', 'Australia',
  'Austria', 'Azerbaijan', 'Bahrain', 'Bangladesh', 'Belarus', 'Belgium', 'Bolivia', 'Bosnia and Herzegovina',
  'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Cambodia', 'Cameroon', 'Canada', 'Chile', 'China',
  'Colombia', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Denmark',
  'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Estonia', 'Ethiopia', 'Finland', 'France',
  'Georgia', 'Germany', 'Ghana', 'Greece', 'Guatemala', 'Honduras', 'Hungary', 'Iceland', 'India',
  'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan',
  'Kenya', 'Kuwait', 'Kyrgyzstan', 'Latvia', 'Lebanon', 'Libya', 'Lithuania', 'Luxembourg', 'Malaysia',
  'Malta', 'Mexico', 'Moldova', 'Mongolia', 'Morocco', 'Mozambique', 'Myanmar', 'Nepal', 'Netherlands',
  'New Zealand', 'Nicaragua', 'Nigeria', 'North Korea', 'Norway', 'Oman', 'Pakistan', 'Palestine',
  'Panama', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia',
  'Saudi Arabia', 'Senegal', 'Serbia', 'Singapore', 'Slovakia', 'Slovenia', 'Somalia', 'South Africa',
  'South Korea', 'Spain', 'Sri Lanka', 'Sudan', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tajikistan',
  'Tanzania', 'Thailand', 'Tunisia', 'Turkey', 'Turkmenistan', 'Uganda', 'Ukraine', 'United Arab Emirates',
  'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe',
];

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

const inputFocusStyle: React.CSSProperties = {
  borderColor: '#ff6b35',
  boxShadow: '0 0 0 3px rgba(255, 107, 53, 0.15)',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: 'var(--rover-text-secondary)',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  marginBottom: '8px',
};

const errorStyle: React.CSSProperties = {
  color: '#ff453a',
  fontSize: '12px',
  marginTop: '6px',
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

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  optional?: boolean;
  placeholder?: string;
  onBlur?: () => void;
  error?: string;
}

const InputField: React.FC<InputFieldProps> = ({
  label, value, onChange, required: _required, optional, placeholder, onBlur, error
}) => {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label style={labelStyle}>
        {label}
        {optional && <OptionalBadge />}
      </label>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); onBlur?.(); }}
        style={{ ...inputStyle, ...(focused ? inputFocusStyle : {}) }}
      />
      {error && <p style={errorStyle}>{error}</p>}
    </div>
  );
};

const Step1_Identity: React.FC<StepProps> = ({ data, updateField }) => {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [selectFocused, setSelectFocused] = useState(false);
  const [textareaFocused, setTextareaFocused] = useState(false);

  const touch = (field: string) => setTouched(prev => ({ ...prev, [field]: true }));

  const getError = (field: string, value: string, label: string) => {
    if (!touched[field]) return '';
    if (!value.trim()) return `${label} is required.`;
    return '';
  };

  const descLen = data.projectDescription.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

      {/* Row 1: Project Name + Reference Tag */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <InputField
          label="Project Name"
          value={data.projectName}
          onChange={v => updateField('projectName', v)}
          required
          placeholder="e.g. Water Treatment Plant Upgrade"
          onBlur={() => touch('projectName')}
          error={getError('projectName', data.projectName, 'Project Name')}
        />
        <InputField
          label="Project Reference / Tag"
          value={data.referenceTag}
          onChange={v => updateField('referenceTag', v)}
          optional
          placeholder="e.g. PRJ-2024-001"
          onBlur={() => touch('referenceTag')}
        />
      </div>

      {/* Row 2: Client + Company */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <InputField
          label="Client / End-User Name"
          value={data.clientName}
          onChange={v => updateField('clientName', v)}
          required
          placeholder="e.g. Aramco"
          onBlur={() => touch('clientName')}
          error={getError('clientName', data.clientName, 'Client Name')}
        />
        <InputField
          label="Company / Contractor Name"
          value={data.companyName}
          onChange={v => updateField('companyName', v)}
          required
          placeholder="e.g. Segmic Engineering"
          onBlur={() => touch('companyName')}
          error={getError('companyName', data.companyName, 'Company Name')}
        />
      </div>

      {/* Row 3: City + Country */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <InputField
          label="Project Location — City"
          value={data.projectCity}
          onChange={v => updateField('projectCity', v)}
          required
          placeholder="e.g. Riyadh"
          onBlur={() => touch('projectCity')}
          error={getError('projectCity', data.projectCity, 'City')}
        />
        <div>
          <label style={labelStyle}>Country</label>
          <select
            value={data.projectCountry}
            onChange={e => updateField('projectCountry', e.target.value)}
            onFocus={() => setSelectFocused(true)}
            onBlur={() => { setSelectFocused(false); touch('projectCountry'); }}
            style={{
              ...inputStyle,
              cursor: 'pointer',
              appearance: 'none',
              WebkitAppearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.5)' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: 'right 14px center',
              paddingRight: '36px',
              ...(selectFocused ? inputFocusStyle : {}),
            }}
          >
            <option value="" style={{ background: '#1a1a1a' }}>Select country…</option>
            {COUNTRIES.map(c => (
              <option key={c} value={c} style={{ background: '#1a1a1a' }}>{c}</option>
            ))}
          </select>
          {touched.projectCountry && !data.projectCountry && (
            <p style={errorStyle}>Country is required.</p>
          )}
        </div>
      </div>

      {/* Project Description */}
      <div>
        <label style={labelStyle}>Project Description</label>
        <textarea
          value={data.projectDescription}
          onChange={e => updateField('projectDescription', e.target.value)}
          onFocus={() => setTextareaFocused(true)}
          onBlur={() => { setTextareaFocused(false); touch('projectDescription'); }}
          placeholder="Describe the project scope, objectives, and key requirements…"
          rows={5}
          style={{
            ...inputStyle,
            resize: 'vertical',
            minHeight: '120px',
            ...(textareaFocused ? inputFocusStyle : {}),
          }}
        />
        {/* Char counter */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
          {touched.projectDescription && !data.projectDescription.trim() ? (
            <p style={{ ...errorStyle, margin: 0 }}>Project Description is required.</p>
          ) : (
            <span />
          )}
          <span style={{
            fontSize: '12px',
            color: descLen < 30 ? '#ff6b35' : 'var(--rover-text-secondary)',
            fontWeight: descLen < 30 ? 600 : 400,
          }}>
            {descLen} / 30 min chars
          </span>
        </div>
        {touched.projectDescription && data.projectDescription.trim() && descLen < 30 && (
          <p style={errorStyle}>Description must be at least 30 characters.</p>
        )}
      </div>

      {/* ── Reference Documents (multi-upload) ──────────────────────────── */}
      <ReferenceDocumentsSection
        files={data.projectDocuments || []}
        onChange={(updated) => updateField('projectDocuments', updated)}
      />
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Reference Documents Section
// ─────────────────────────────────────────────────────────────────────────────

interface ReferenceDocsProps {
  files   : ProjectReferenceFile[];
  onChange: (files: ProjectReferenceFile[]) => void;
}

const ACCEPTED_HINT = 'PDF, TXT, MD, CSV, JSON, DOCX, XLSX, images, drawings — max 20 MB each';

const ReferenceDocumentsSection: React.FC<ReferenceDocsProps> = ({ files, onChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [extracting, setExtracting] = useState<string[]>([]); // file names currently being parsed

  const addFiles = async (incoming: File[]) => {
    const accepted = incoming.filter((f) => f.size <= 20 * 1024 * 1024); // 20 MB
    setExtracting((cur) => [...cur, ...accepted.map((f) => f.name)]);

    const newRefs: ProjectReferenceFile[] = await Promise.all(
      accepted.map(async (file) => {
        const { text } = await extractTextFromFile(file);
        return {
          id        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          name      : file.name,
          mimeType  : file.type,
          size      : file.size,
          contentText: text,
          addedAt   : new Date().toISOString(),
        };
      }),
    );

    onChange([...files, ...newRefs]);
    setExtracting((cur) => cur.filter((n) => !accepted.some((f) => f.name === n)));
  };

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    addFiles(Array.from(e.target.files));
    e.target.value = ''; // allow re-selecting the same file
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) addFiles(Array.from(e.dataTransfer.files));
  };

  const removeFile = (id: string) => onChange(files.filter((f) => f.id !== id));

  return (
    <div>
      <label style={labelStyle}>
        Reference Documents
        <OptionalBadge />
      </label>
      <p style={{ fontSize: '12px', color: 'var(--rover-text-tertiary)', margin: '0 0 10px 0' }}>
        Upload RFPs, specifications, P&amp;IDs, datasheets, or any project documents. Their content
        will inform the AI when generating subsequent wizard suggestions and final documents.
      </p>

      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        style={{
          border       : `1.5px dashed ${isDragging ? '#ff6b35' : 'var(--rover-glass-border)'}`,
          borderRadius : '14px',
          padding      : '22px',
          textAlign    : 'center',
          cursor       : 'pointer',
          background   : isDragging ? 'rgba(255,107,53,0.06)' : 'var(--rover-glass)',
          transition   : 'all 0.2s ease',
        }}
      >
        <Upload size={20} style={{ color: 'var(--rover-text-secondary)', margin: '0 auto 6px' }} />
        <p style={{ fontSize: '13px', color: 'var(--rover-text)', margin: 0, fontWeight: 500 }}>
          Drop files here or click to upload
        </p>
        <p style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', margin: '4px 0 0 0' }}>
          {ACCEPTED_HINT}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          onChange={handleSelect}
          accept=".pdf,.txt,.md,.csv,.json,.xml,.docx,.xlsx,.dwg,.dxf,.png,.jpg,.jpeg,.webp"
          style={{ display: 'none' }}
        />
      </div>

      {/* File list */}
      {(files.length > 0 || extracting.length > 0) && (
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {files.map((f) => (
            <div
              key={f.id}
              style={{
                display      : 'flex',
                alignItems   : 'center',
                gap          : '12px',
                padding      : '10px 14px',
                background   : 'var(--rover-glass)',
                border       : '1px solid var(--rover-glass-border)',
                borderRadius : '12px',
              }}
            >
              <div
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'var(--rover-surface)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--rover-text-secondary)', fontSize: 9, fontWeight: 700,
                  letterSpacing: '0.04em', flexShrink: 0,
                }}
              >
                {fileTypeBadge(f).slice(0, 4)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0, fontSize: 13, color: 'var(--rover-text)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}
                >
                  {f.name}
                </p>
                <p style={{ margin: '2px 0 0 0', fontSize: 11, color: 'var(--rover-text-tertiary)' }}>
                  {formatBytes(f.size)}
                  {f.contentText
                    ? <> · <Check size={9} style={{ display: 'inline', verticalAlign: 'middle' }} /> Text extracted ({f.contentText.length.toLocaleString()} chars)</>
                    : <> · Metadata only (binary file)</>}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeFile(f.id)}
                style={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: 'rgba(255,69,58,0.12)', color: '#ff453a',
                  border: 'none', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                }}
                title="Remove"
              >
                <X size={13} />
              </button>
            </div>
          ))}

          {extracting.map((name) => (
            <div
              key={`extracting-${name}`}
              style={{
                display      : 'flex',
                alignItems   : 'center',
                gap          : '12px',
                padding      : '10px 14px',
                background   : 'var(--rover-glass)',
                border       : '1px solid var(--rover-glass-border)',
                borderRadius : '12px',
                opacity      : 0.7,
              }}
            >
              <Loader2 size={14} className="animate-spin" style={{ color: '#ff6b35' }} />
              <span style={{ fontSize: 12, color: 'var(--rover-text-secondary)' }}>
                Extracting <strong>{name}</strong>…
              </span>
            </div>
          ))}
        </div>
      )}

      {files.length === 0 && extracting.length === 0 && (
        <p style={{ marginTop: '8px', fontSize: '11px', color: 'var(--rover-text-tertiary)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <FileText size={11} /> No reference documents added yet.
        </p>
      )}
    </div>
  );
};

export default Step1_Identity;
