import { useState } from 'react';
import { MoreHorizontal, Copy, Trash2, ExternalLink, Pencil, FileOutput } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type { Project, ProjectStatus } from '../../types/project-studio';

interface ProjectCardProps {
  project: Project;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onReselectDocuments: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 0) {
    if (diffHours === 0) {
      if (diffMins === 0) return 'just now';
      return `${diffMins} min${diffMins !== 1 ? 's' : ''} ago`;
    }
    return `${diffHours} hr${diffHours !== 1 ? 's' : ''} ago`;
  }
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} wk${Math.floor(diffDays / 7) !== 1 ? 's' : ''} ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} mo ago`;
  return `${Math.floor(diffDays / 365)} yr ago`;
}

const STATUS_CONFIG: Record<ProjectStatus, { label: string; bg: string; color: string }> = {
  draft: { label: 'Draft', bg: 'rgba(255,255,255,0.08)', color: 'var(--rover-text-secondary)' },
  in_progress: { label: 'In Progress', bg: 'rgba(255,107,53,0.15)', color: '#ff6b35' },
  complete: { label: 'Complete', bg: 'rgba(48,209,88,0.15)', color: 'var(--rover-stock-green)' },
};

function formatIndustry(raw: string): string {
  return raw.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const menuItemStyle = (color = 'var(--rover-text-secondary)'): React.CSSProperties => ({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '9px 14px',
  fontSize: '12px',
  background: 'none',
  border: 'none',
  borderBottom: '1px solid var(--rover-glass-border)',
  color,
  cursor: 'pointer',
  fontFamily: 'inherit',
  textAlign: 'left',
  transition: 'background 0.12s',
});

export function ProjectCard({ project, onOpen, onEdit, onReselectDocuments, onDuplicate, onDelete }: ProjectCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const status = STATUS_CONFIG[project.status] ?? STATUS_CONFIG.draft;
  const progressPct = project.totalUnlocked > 0
    ? Math.round((project.generatedCount / project.totalUnlocked) * 100)
    : 0;
  const industryLabel = project.wizardData?.industry ? formatIndustry(project.wizardData.industry) : null;

  const closeMenu = () => { setMenuOpen(false); setConfirmDelete(false); };

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-3 transition-all cursor-default select-none"
      style={{ ...glassCardStyle, position: 'relative' }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.filter = 'var(--rover-card-hover)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.filter = 'none'; }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold truncate leading-tight" style={{ color: 'var(--rover-text)' }}>
            {project.name}
          </h3>
          <p className="text-[12px] mt-0.5 truncate" style={{ color: 'var(--rover-text-secondary)' }}>
            {project.clientName}
            {project.companyName && project.companyName !== project.clientName ? ` · ${project.companyName}` : ''}
          </p>
        </div>
        <span className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: status.bg, color: status.color }}>
          {status.label}
        </span>
      </div>

      {/* Industry tag */}
      {industryLabel && (
        <div>
          <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'var(--rover-surface)', color: 'var(--rover-text-tertiary)' }}>
            {industryLabel}
          </span>
        </div>
      )}

      {/* Progress */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>Documents generated</span>
          <span className="text-[10px] font-medium" style={{ color: 'var(--rover-text-secondary)' }}>
            {project.generatedCount} / {project.totalUnlocked}
          </span>
        </div>
        <div className="h-[3px] rounded-full overflow-hidden" style={{ background: 'var(--rover-glass-border)' }}>
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%`, background: '#ff6b35' }} />
        </div>
      </div>

      {/* Date */}
      <p className="text-[10px]" style={{ color: 'var(--rover-text-tertiary)' }}>
        Created {formatRelativeDate(project.createdAt)}
      </p>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        {/* View */}
        <button
          onClick={() => onOpen(project.id)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-medium transition-colors"
          style={{ background: '#ff6b35', color: '#fff' }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#ff8555'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#ff6b35'; }}
        >
          <ExternalLink size={12} />
          View
        </button>

        {/* Edit shortcut */}
        <button
          onClick={() => onEdit(project.id)}
          className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors"
          title="Edit project"
          style={{ background: 'var(--rover-glass)', border: '1px solid var(--rover-glass-border)', color: 'var(--rover-text-secondary)' }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#ff6b35'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text-secondary)'; }}
        >
          <Pencil size={13} />
        </button>

        {/* More menu */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => { setMenuOpen((v) => !v); setConfirmDelete(false); }}
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors"
            style={{ background: 'var(--rover-glass)', border: '1px solid var(--rover-glass-border)', color: 'var(--rover-text-secondary)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--rover-glass-hover)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--rover-glass)'; }}
          >
            <MoreHorizontal size={14} />
          </button>

          {menuOpen && (
            <div
              className="absolute bottom-full right-0 mb-1 rounded-xl overflow-hidden z-50 w-52"
              style={{
                background: 'rgba(18,18,18,0.97)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid var(--rover-glass-border)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              }}
            >
              {!confirmDelete ? (
                <>
                  <button
                    style={menuItemStyle()}
                    onClick={() => { onReselectDocuments(project.id); closeMenu(); }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,107,53,0.08)'; (e.currentTarget as HTMLButtonElement).style.color = '#ff6b35'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; (e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text-secondary)'; }}
                  >
                    <FileOutput size={13} />
                    Reselect Documents
                  </button>
                  <button
                    style={menuItemStyle()}
                    onClick={() => { onDuplicate(project.id); closeMenu(); }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                  >
                    <Copy size={13} />
                    Duplicate
                  </button>
                  <button
                    style={{ ...menuItemStyle('var(--rover-stock-red)'), borderBottom: 'none' }}
                    onClick={() => setConfirmDelete(true)}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,69,58,0.08)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                  >
                    <Trash2 size={13} />
                    Delete
                  </button>
                </>
              ) : (
                <div style={{ padding: '14px' }}>
                  <p style={{ fontSize: '12px', color: 'var(--rover-text)', marginBottom: '10px', textAlign: 'center' }}>
                    Delete this project?
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => { onDelete(project.id); closeMenu(); }}
                      style={{ flex: 1, padding: '7px', borderRadius: '8px', background: 'var(--rover-stock-red)', color: '#fff', border: 'none', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setConfirmDelete(false)}
                      style={{ flex: 1, padding: '7px', borderRadius: '8px', background: 'var(--rover-glass)', color: 'var(--rover-text-secondary)', border: '1px solid var(--rover-glass-border)', fontSize: '12px', cursor: 'pointer' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Overlay to close menu */}
      {menuOpen && <div className="fixed inset-0 z-40" onClick={closeMenu} />}
    </div>
  );
}
