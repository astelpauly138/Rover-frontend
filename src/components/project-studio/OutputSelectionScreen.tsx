import { useState } from 'react';
import { ChevronDown, ChevronRight, ArrowLeft, Zap } from 'lucide-react';
import { glassCardStyle } from '../../styles/glass';
import type {
  ProjectWizardData,
  OutputDocument,
  OutputDocumentType,
} from '../../types/project-studio';
import { OutputDocumentCard } from './OutputDocumentCard';
import { LockedOutputCard } from './LockedOutputCard';
import { GenerationProgressScreen } from './GenerationProgressScreen';

interface OutputSelectionScreenProps {
  projectData: ProjectWizardData;
  unlockedOutputs: OutputDocument[];
  selectedOutputs: OutputDocumentType[];
  onToggleOutput: (id: OutputDocumentType) => void;
  onGenerate: () => void;
  onBackToEdit: (step?: number) => void;
  generationStatus : Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>;
  docProgress      : Map<OutputDocumentType, number>;
  isGenerating     : boolean;
  lockedOutputs?   : OutputDocument[];
  onGenerationComplete?: () => void;
}

export function OutputSelectionScreen({
  projectData,
  unlockedOutputs,
  selectedOutputs,
  onToggleOutput,
  onGenerate,
  onBackToEdit,
  generationStatus,
  docProgress,
  isGenerating,
  lockedOutputs = [],
  onGenerationComplete,
}: OutputSelectionScreenProps) {
  const [lockedExpanded, setLockedExpanded] = useState(false);

  const totalUnlocked = unlockedOutputs.length;
  const totalLocked = lockedOutputs.length;
  const selectedCount = selectedOutputs.length;

  // When generating, show progress screen
  if (isGenerating) {
    return (
      <GenerationProgressScreen
        selectedOutputs={selectedOutputs}
        generationStatus={generationStatus}
        docProgress={docProgress}
        onComplete={onGenerationComplete ?? (() => {})}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div
        className="px-6 py-5 shrink-0"
        style={{ borderBottom: '1px solid var(--rover-glass-border)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              className="text-[20px] font-bold tracking-tight"
              style={{ color: 'var(--rover-text)' }}
            >
              Select Documents to Generate
            </h2>
            {projectData.projectName && (
              <p className="text-[13px] mt-0.5" style={{ color: 'var(--rover-text-secondary)' }}>
                {projectData.projectName}
                {projectData.clientName ? ` · ${projectData.clientName}` : ''}
              </p>
            )}
          </div>

          {/* Stat pill */}
          <div
            className="shrink-0 rounded-xl px-3 py-2 text-center"
            style={glassCardStyle}
          >
            <p
              className="text-[18px] font-bold leading-none"
              style={{ color: '#ff6b35' }}
            >
              {totalUnlocked}
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--rover-text-tertiary)' }}>
              of {totalUnlocked + totalLocked} required
            </p>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Available documents */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3
              className="text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: 'var(--rover-text-tertiary)' }}
            >
              Required for this Project
            </h3>
            {totalUnlocked > 0 && (
              <button
                onClick={() => {
                  // Select all / deselect all
                  const allSelected = unlockedOutputs.every((d) =>
                    selectedOutputs.includes(d.id)
                  );
                  unlockedOutputs.forEach((d) => {
                    const isSelected = selectedOutputs.includes(d.id);
                    if (allSelected ? isSelected : !isSelected) {
                      onToggleOutput(d.id);
                    }
                  });
                }}
                className="text-[11px] transition-colors"
                style={{ color: '#ff6b35' }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLButtonElement).style.opacity = '0.75')
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLButtonElement).style.opacity = '1')
                }
              >
                {unlockedOutputs.every((d) => selectedOutputs.includes(d.id))
                  ? 'Deselect All'
                  : 'Select All'}
              </button>
            )}
          </div>

          {totalUnlocked === 0 ? (
            <div
              className="rounded-2xl px-5 py-8 text-center"
              style={glassCardStyle}
            >
              <p className="text-[13px]" style={{ color: 'var(--rover-text-tertiary)' }}>
                No documents unlocked yet. Complete more wizard steps to unlock documents.
              </p>
              <button
                onClick={() => onBackToEdit(1)}
                className="mt-3 text-[12px] underline transition-opacity"
                style={{ color: '#ff6b35' }}
              >
                Go back to edit inputs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {unlockedOutputs.map((doc) => (
                <OutputDocumentCard
                  key={doc.id}
                  document={doc}
                  selected={selectedOutputs.includes(doc.id)}
                  onToggle={onToggleOutput}
                  generationStatus={generationStatus.get(doc.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Locked documents (collapsible) */}
        {totalLocked > 0 && (
          <section>
            <button
              onClick={() => setLockedExpanded((v) => !v)}
              className="flex items-center gap-2 mb-3 transition-opacity"
              style={{ color: 'var(--rover-text-tertiary)' }}
              onMouseEnter={(e) =>
                ((e.currentTarget as HTMLButtonElement).style.opacity = '0.75')
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLButtonElement).style.opacity = '1')
              }
            >
              {lockedExpanded ? (
                <ChevronDown size={13} />
              ) : (
                <ChevronRight size={13} />
              )}
              <span className="text-[11px] font-semibold uppercase tracking-widest">
                Other Available Documents ({totalLocked}) — add if needed
              </span>
            </button>

            {lockedExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {lockedOutputs.map((doc) => (
                  <LockedOutputCard
                    key={doc.id}
                    document={doc}
                    selected={selectedOutputs.includes(doc.id)}
                    onAdd={onToggleOutput}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Bottom action bar */}
      <div
        className="shrink-0 px-6 py-4 flex items-center justify-between gap-4"
        style={{
          borderTop: '1px solid var(--rover-glass-border)',
          background: 'var(--rover-glass)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        <button
          onClick={() => onBackToEdit()}
          className="flex items-center gap-1.5 text-[13px] transition-opacity"
          style={{ color: 'var(--rover-text-secondary)' }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text)')
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text-secondary)')
          }
        >
          <ArrowLeft size={14} />
          Go Back to Edit Inputs
        </button>

        <button
          onClick={onGenerate}
          disabled={selectedCount === 0 || isGenerating}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-all"
          style={{
            background:
              selectedCount === 0 || isGenerating
                ? 'rgba(255,107,53,0.3)'
                : '#ff6b35',
            color: selectedCount === 0 || isGenerating ? 'rgba(255,255,255,0.4)' : '#fff',
            cursor: selectedCount === 0 || isGenerating ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => {
            if (selectedCount > 0 && !isGenerating)
              (e.currentTarget as HTMLButtonElement).style.background = '#ff8555';
          }}
          onMouseLeave={(e) => {
            if (selectedCount > 0 && !isGenerating)
              (e.currentTarget as HTMLButtonElement).style.background = '#ff6b35';
          }}
        >
          <Zap size={14} />
          Generate {selectedCount > 0 ? `${selectedCount} ` : ''}Selected Document
          {selectedCount !== 1 ? 's' : ''}
        </button>
      </div>
    </div>
  );
}
