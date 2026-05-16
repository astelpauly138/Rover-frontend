import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Upload, Save, CheckCircle2, Palette, Building2,
  MapPin, Hash, Sparkles, Eye, RefreshCw, AlertCircle,
  Pencil, X as XIcon, Mail, Phone, Globe,
} from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { CompanyProfile } from '../../types/company-profile';
import { DEFAULT_COMPANY_PROFILE } from '../../types/company-profile';
import { extractDominantColors } from '../../lib/colorExtractor';
import { loadPdfSettings, savePdfSettings, type PdfDownloadSettings } from '../../lib/pdfClient';
import {
  useCompanyProfile,
  useSaveCompanyProfile,
  uploadCompanyLogo,
} from '../../hooks/queries/use-company-profile';
import { useAuth } from '../../context/AuthContext';

// ── Helpers ──────────────────────────────────────────────────────────────────

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '11px', fontWeight: 600,
  letterSpacing: '0.07em', textTransform: 'uppercase',
  color: 'var(--rover-text-tertiary)', marginBottom: '6px',
};

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--rover-glass)',
  border: '1px solid var(--rover-glass-border)', borderRadius: '10px',
  padding: '10px 14px', color: 'var(--rover-text)',
  fontSize: '13px', outline: 'none', fontFamily: 'inherit',
};

function Field({ label, value, onChange, placeholder, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string;
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
    </div>
  );
}

// ── PDF Cover Preview ─────────────────────────────────────────────────────────

function CoverPreview({ profile }: { profile: CompanyProfile }) {
  const { primaryColor, secondaryColor, logoDataUrl, companyName, tagline } = profile;

  return (
    <div style={{
      width: '100%', aspectRatio: '0.707', borderRadius: '10px',
      overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)',
      display: 'flex', flexDirection: 'column', background: '#fff',
      fontSize: '6px', // scale everything down
    }}>
      {/* Top band */}
      <div style={{
        background: primaryColor, padding: '8% 10%',
        display: 'flex', alignItems: 'center', gap: '6px',
      }}>
        {logoDataUrl
          ? <img src={logoDataUrl} alt="logo"
              style={{ height: '18px', maxWidth: '50px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
          : <div style={{
              width: '18px', height: '18px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: '9px', fontWeight: 900,
            }}>{(companyName || 'C')[0]}</div>
        }
        <div>
          <div style={{ fontSize: '7px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
            {companyName || 'Company Name'}
          </div>
          {tagline && <div style={{ fontSize: '5px', color: 'rgba(255,255,255,0.7)' }}>{tagline}</div>}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, padding: '8% 10%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ fontSize: '5px', fontWeight: 700, color: secondaryColor, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}>
          Engineering Document
        </div>
        <div style={{
          fontSize: '11px', fontWeight: 900, color: '#0a0a0a', lineHeight: 1.1,
          borderLeft: `2px solid ${primaryColor}`, paddingLeft: '5px', marginBottom: '3px',
        }}>
          Document Title
        </div>
        <div style={{ fontSize: '5.5px', color: '#555', paddingLeft: '7px', marginBottom: '10px' }}>
          Project Name
        </div>

        {/* Mini table */}
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '3px', overflow: 'hidden', fontSize: '4.5px' }}>
          {[['Project', 'Project Name'], ['Client', 'Client Name'], ['Revision', 'Rev A'], ['Date', new Date().toLocaleDateString('en-GB')]].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', borderBottom: '1px solid #f0f0f0' }}>
              <div style={{ width: '35%', padding: '2px 4px', background: '#f8f8f8', fontWeight: 700, color: '#666' }}>{k}</div>
              <div style={{ padding: '2px 4px', color: '#1a1a1a' }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom band */}
      <div style={{ background: secondaryColor, padding: '3% 10%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '4px', color: 'rgba(255,255,255,0.85)' }}>
          {[profile.city, profile.country].filter(Boolean).join(' · ') || 'Address · Country'}
        </div>
        <div style={{ fontSize: '4px', color: 'rgba(255,255,255,0.6)', fontStyle: 'italic' }}>Confidential</div>
      </div>
    </div>
  );
}

// ── Preview field (read-only display of one labeled value) ───────────────────

function PreviewField({ label, value, icon }: {
  label: string; value: string; icon?: React.ReactNode;
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        fontSize: '14px', color: 'var(--rover-text)', marginTop: '4px',
      }}>
        {icon && <span style={{ color: 'var(--rover-text-tertiary)' }}>{icon}</span>}
        {value
          ? value
          : <span style={{ color: 'var(--rover-text-tertiary)', fontStyle: 'italic' }}>—</span>}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export function CompanyProfilePage() {
  const { user } = useAuth();
  const { data: serverProfile } = useCompanyProfile();
  const saveMutation = useSaveCompanyProfile();

  const [profile, setProfile]       = useState<CompanyProfile>(DEFAULT_COMPANY_PROFILE);
  const [pdfSettings, setPdfSettings] = useState<PdfDownloadSettings>(loadPdfSettings);
  const [saved, setSaved]           = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>('');
  // View vs edit mode. When the user already has a saved profile we open in
  // view mode (read-only summary + Edit button). New users land in edit mode.
  const [mode, setMode] = useState<'view' | 'edit'>('edit');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const initialized   = useRef(false);

  // First time the backend's profile arrives, seed local state AND choose
  // mode. After that, don't auto-overwrite (so a background refetch doesn't
  // clobber edits in progress).
  useEffect(() => {
    if (serverProfile && !initialized.current) {
      setProfile(serverProfile);
      setMode(serverProfile.companyName ? 'view' : 'edit');
      initialized.current = true;
    }
  }, [serverProfile]);

  // Sync logo preview
  useEffect(() => setLogoPreview(profile.logoDataUrl), [profile.logoDataUrl]);

  const update = useCallback((field: keyof CompanyProfile, value: unknown) => {
    setProfile((p) => ({ ...p, [field]: value }));
  }, []);

  // ── Logo upload ──────────────────────────────────────────────────────────
  // Uploads directly to Supabase Storage at rover/logos/{user_id}/logo.{ext}.
  // The path-based RLS policy enforces that you can only write into your own
  // folder, so a stolen JWT can't replace someone else's logo.
  const handleLogoFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    if (!user) return;

    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadCompanyLogo(user.id, file);
      setProfile((p) => ({ ...p, logoDataUrl: url }));

      if (profile.useAutoColors) {
        setExtracting(true);
        try {
          const [c1, c2] = await extractDominantColors(url);
          setProfile((p) => ({ ...p, logoDataUrl: url, primaryColor: c1, secondaryColor: c2 }));
        } finally {
          setExtracting(false);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  }, [profile.useAutoColors, user]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleLogoFile(file);
  }, [handleLogoFile]);

  const handleAutoExtract = useCallback(async () => {
    if (!profile.logoDataUrl) return;
    setExtracting(true);
    try {
      const [c1, c2] = await extractDominantColors(profile.logoDataUrl);
      setProfile((p) => ({ ...p, primaryColor: c1, secondaryColor: c2 }));
    } finally {
      setExtracting(false);
    }
  }, [profile.logoDataUrl]);

  // ── Save / Edit / Cancel ─────────────────────────────────────────────────
  const handleSave = useCallback(() => {
    savePdfSettings(pdfSettings);  // still localStorage — UX preference, not user data
    saveMutation.mutate(profile, {
      onSuccess: () => {
        setSaved(true);
        setMode('view');  // drop back to the read-only preview
        setTimeout(() => setSaved(false), 2500);
      },
    });
  }, [profile, pdfSettings, saveMutation]);

  /** Enter edit mode (from view). Profile state already mirrors serverProfile. */
  const handleEdit = useCallback(() => {
    setMode('edit');
    setUploadError(null);
  }, []);

  /** Discard unsaved changes and return to view. */
  const handleCancel = useCallback(() => {
    if (serverProfile) setProfile(serverProfile);
    setUploadError(null);
    setMode('view');
  }, [serverProfile]);

  // ── Section header ────────────────────────────────────────────────────────
  const SectionHeader = ({ icon, title }: { icon: React.ReactNode; title: string }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
      <div style={{ color: '#ff6b35' }}>{icon}</div>
      <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#ff6b35', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {title}
      </h3>
    </div>
  );

  return (
    <div style={{ height: 'calc(100vh - 70px)', overflowY: 'auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--rover-text)', margin: 0 }}>Company Profile</h1>
          <p style={{ fontSize: '13px', color: 'var(--rover-text-secondary)', marginTop: '4px' }}>
            Used on all generated PDF documents — cover page, header & footer.
          </p>
        </div>
        {mode === 'view' ? (
          <button
            onClick={handleEdit}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 22px', borderRadius: '12px',
              background: '#ff6b35', border: 'none', color: '#fff',
              fontSize: '13px', fontWeight: 700, cursor: 'pointer', outline: 'none',
              transition: 'all 0.2s',
            }}
          >
            <Pencil size={15} />
            Edit Company Profile
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={handleCancel}
              disabled={saveMutation.isPending}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '10px 20px', borderRadius: '12px',
                background: 'transparent',
                border: '1px solid var(--rover-glass-border)',
                color: 'var(--rover-text-secondary)',
                fontSize: '13px', fontWeight: 600, cursor: 'pointer', outline: 'none',
              }}
            >
              <XIcon size={15} />
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 22px', borderRadius: '12px',
                background: saved ? 'rgba(48,209,88,0.15)' : '#ff6b35',
                border: saved ? '1px solid rgba(48,209,88,0.4)' : 'none',
                color: saved ? '#30d158' : '#fff',
                fontSize: '13px', fontWeight: 700,
                cursor: saveMutation.isPending ? 'wait' : 'pointer',
                outline: 'none', transition: 'all 0.2s',
                opacity: saveMutation.isPending ? 0.7 : 1,
              }}
            >
              {saved ? <CheckCircle2 size={16} /> :
                saveMutation.isPending
                  ? <RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Save size={16} />}
              {saved ? 'Saved!' : saveMutation.isPending ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        )}
      </div>

      {/* Two-column layout: form + live preview */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px', alignItems: 'start' }}>

        {/* ── Left: Form (edit mode) or Preview (view mode) ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* ── VIEW MODE: read-only summary of the saved profile ── */}
          {mode === 'view' && (
            <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '28px' }}>
              {/* Header strip — logo + name */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: '20px',
                marginBottom: '24px', paddingBottom: '20px',
                borderBottom: '1px solid var(--rover-glass-border)',
              }}>
                {profile.logoDataUrl ? (
                  <img src={profile.logoDataUrl} alt="logo"
                    style={{
                      height: '64px', maxWidth: '160px', objectFit: 'contain',
                      background: '#fff', borderRadius: '10px', padding: '8px',
                    }} />
                ) : (
                  <div style={{
                    width: '64px', height: '64px', borderRadius: '50%',
                    background: profile.primaryColor,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: '24px', fontWeight: 900, flexShrink: 0,
                  }}>
                    {(profile.companyName || 'C')[0].toUpperCase()}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <h2 style={{
                    fontSize: '20px', fontWeight: 800,
                    color: 'var(--rover-text)', margin: 0,
                  }}>
                    {profile.companyName || 'Unnamed company'}
                  </h2>
                  {profile.tagline && (
                    <p style={{
                      fontSize: '13px', color: 'var(--rover-text-secondary)',
                      margin: '4px 0 0',
                    }}>
                      {profile.tagline}
                    </p>
                  )}
                </div>
              </div>

              {/* Contact + location grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                <PreviewField label="Email" value={profile.email} icon={<Mail size={13} />} />
                <PreviewField label="Phone" value={profile.phone} icon={<Phone size={13} />} />
                <PreviewField label="Website" value={profile.website} icon={<Globe size={13} />} />
                <PreviewField label="Registration No." value={profile.registrationNo} />
                <PreviewField label="City" value={profile.city} />
                <PreviewField label="Country" value={profile.country} />
                <div style={{ gridColumn: '1/-1' }}>
                  <PreviewField
                    label="Address"
                    icon={<MapPin size={13} />}
                    value={[profile.addressLine1, profile.addressLine2]
                      .filter(Boolean).join(', ')}
                  />
                </div>
              </div>

              {/* Brand colors */}
              <div style={{
                marginTop: '22px', paddingTop: '20px',
                borderTop: '1px solid var(--rover-glass-border)',
              }}>
                <label style={labelStyle}>Brand Colors</label>
                <div style={{ display: 'flex', gap: '20px', marginTop: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '8px',
                      background: profile.primaryColor,
                      border: '1px solid rgba(255,255,255,0.15)',
                    }} />
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)' }}>Primary</div>
                      <div style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
                        {profile.primaryColor}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '8px',
                      background: profile.secondaryColor,
                      border: '1px solid rgba(255,255,255,0.15)',
                    }} />
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)' }}>Secondary</div>
                      <div style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
                        {profile.secondaryColor}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── EDIT MODE: the existing forms ── */}
          {mode === 'edit' && (<>

          {/* Logo & Colors */}
          <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '24px' }}>
            <SectionHeader icon={<Palette size={16} />} title="Brand Identity" />

            {/* Logo upload */}
            <label style={labelStyle}>Company Logo</label>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '2px dashed rgba(255,107,53,0.35)',
                borderRadius: '12px', padding: '20px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px',
                cursor: 'pointer', transition: 'all 0.15s', marginBottom: '16px',
                background: 'rgba(255,107,53,0.04)',
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,107,53,0.6)')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(255,107,53,0.35)')}
            >
              {uploading ? (
                <RefreshCw size={28} color="#ff6b35" style={{ animation: 'spin 1s linear infinite' }} />
              ) : logoPreview ? (
                <img src={logoPreview} alt="logo" style={{ height: '60px', maxWidth: '200px', objectFit: 'contain' }} />
              ) : (
                <Upload size={28} color="#ff6b35" />
              )}
              <p style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', textAlign: 'center' }}>
                {uploading
                  ? 'Uploading…'
                  : logoPreview
                    ? 'Click or drag to replace logo'
                    : 'Drop your logo here, or click to upload'}
              </p>
              <p style={{ fontSize: '10px', color: 'var(--rover-text-tertiary)' }}>PNG, SVG, JPG — max 1 MB</p>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
              onChange={(e) => e.target.files?.[0] && handleLogoFile(e.target.files[0])} />
            {uploadError && (
              <div style={{
                display: 'flex', alignItems: 'flex-start', gap: '8px',
                padding: '10px 12px', borderRadius: '8px',
                background: 'rgba(255,69,58,0.1)', color: '#ff453a',
                fontSize: '12px', marginBottom: '12px',
              }}>
                <AlertCircle size={14} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>Logo upload failed: {uploadError}</span>
              </div>
            )}

            {/* Color pickers */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Primary Color</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="color" value={profile.primaryColor}
                    onChange={(e) => update('primaryColor', e.target.value)}
                    style={{ width: '40px', height: '36px', borderRadius: '8px', border: '1px solid var(--rover-glass-border)', cursor: 'pointer', background: 'none' }} />
                  <input value={profile.primaryColor} onChange={(e) => update('primaryColor', e.target.value)}
                    style={{ ...inputStyle, flex: 1, fontFamily: 'monospace', fontSize: '12px' }} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Secondary Color</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="color" value={profile.secondaryColor}
                    onChange={(e) => update('secondaryColor', e.target.value)}
                    style={{ width: '40px', height: '36px', borderRadius: '8px', border: '1px solid var(--rover-glass-border)', cursor: 'pointer', background: 'none' }} />
                  <input value={profile.secondaryColor} onChange={(e) => update('secondaryColor', e.target.value)}
                    style={{ ...inputStyle, flex: 1, fontFamily: 'monospace', fontSize: '12px' }} />
                </div>
              </div>
            </div>

            {/* Auto-extract */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                onClick={handleAutoExtract}
                disabled={!profile.logoDataUrl || extracting}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '8px 16px', borderRadius: '9px',
                  border: '1px solid rgba(255,107,53,0.35)',
                  background: 'rgba(255,107,53,0.08)',
                  color: profile.logoDataUrl && !extracting ? '#ff6b35' : 'var(--rover-text-tertiary)',
                  fontSize: '12px', fontWeight: 600,
                  cursor: profile.logoDataUrl && !extracting ? 'pointer' : 'not-allowed',
                  outline: 'none',
                }}
              >
                {extracting ? <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={13} />}
                {extracting ? 'Extracting…' : 'Auto-extract colors from logo'}
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '12px', color: 'var(--rover-text-secondary)' }}>
                <input type="checkbox" checked={profile.useAutoColors}
                  onChange={(e) => update('useAutoColors', e.target.checked)} />
                Auto on upload
              </label>
            </div>
          </div>

          {/* Company Information */}
          <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '24px' }}>
            <SectionHeader icon={<Building2 size={16} />} title="Company Information" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ gridColumn: '1/-1' }}>
                <Field label="Company Name" value={profile.companyName} onChange={(v) => update('companyName', v)} placeholder="e.g. Kabri Engineering" />
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <Field label="Tagline / Slogan" value={profile.tagline} onChange={(v) => update('tagline', v)} placeholder="e.g. Automation & Control Solutions" />
              </div>
              <Field label="Registration No." value={profile.registrationNo} onChange={(v) => update('registrationNo', v)} placeholder="e.g. DED-12345" />
              <Field label="Email" value={profile.email} onChange={(v) => update('email', v)} placeholder="info@company.ae" type="email" />
              <Field label="Phone" value={profile.phone} onChange={(v) => update('phone', v)} placeholder="+971 4 000 0000" />
              <Field label="Website" value={profile.website} onChange={(v) => update('website', v)} placeholder="www.company.ae" />
            </div>
          </div>

          {/* Address */}
          <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '24px' }}>
            <SectionHeader icon={<MapPin size={16} />} title="Address" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ gridColumn: '1/-1' }}>
                <Field label="Address Line 1" value={profile.addressLine1} onChange={(v) => update('addressLine1', v)} placeholder="Office / P.O. Box" />
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <Field label="Address Line 2" value={profile.addressLine2} onChange={(v) => update('addressLine2', v)} placeholder="Building / Area" />
              </div>
              <Field label="City" value={profile.city} onChange={(v) => update('city', v)} placeholder="Dubai" />
              <Field label="Country" value={profile.country} onChange={(v) => update('country', v)} placeholder="United Arab Emirates" />
            </div>
          </div>

          {/* PDF Download Settings */}
          <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '24px' }}>
            <SectionHeader icon={<Hash size={16} />} title="PDF Download Settings" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                <input type="checkbox" checked={pdfSettings.alwaysAsk}
                  onChange={(e) => setPdfSettings((s) => ({ ...s, alwaysAsk: e.target.checked }))}
                  style={{ marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--rover-text)' }}>Always ask for folder location</div>
                  <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', marginTop: '2px' }}>
                    When disabled, uses the remembered folder from your last session (Chrome/Edge only).
                  </div>
                </div>
              </label>
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                <input type="checkbox" checked={pdfSettings.rememberFolder}
                  onChange={(e) => setPdfSettings((s) => ({ ...s, rememberFolder: e.target.checked }))}
                  style={{ marginTop: '2px' }} />
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--rover-text)' }}>Remember folder for this session</div>
                  <div style={{ fontSize: '11px', color: 'var(--rover-text-tertiary)', marginTop: '2px' }}>
                    Reuses the folder you selected without asking again (until you close the tab).
                  </div>
                </div>
              </label>
            </div>
          </div>

          </>)}
        </div>

        {/* ── Right: Live PDF Cover Preview ── */}
        <div style={{ position: 'sticky', top: '24px' }}>
          <div style={{ ...glassCardStyle, borderRadius: '16px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px' }}>
              <Eye size={14} color="#ff6b35" />
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#ff6b35', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                PDF Cover Preview
              </span>
            </div>
            <CoverPreview profile={profile} />
            <p style={{ fontSize: '10px', color: 'var(--rover-text-tertiary)', marginTop: '10px', textAlign: 'center' }}>
              Live preview — updates as you type
            </p>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
