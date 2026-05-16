import React, { useEffect, useState, useCallback } from 'react';
import { X, AlertTriangle, Sparkles, Loader2 } from 'lucide-react';
import { useProjectWizard, hasDraft } from '../../hooks/useProjectWizard';
import { pushError, pushSuggestion } from '../../lib/notifications';
import { subscribeToHighlights, blinkField } from '../../lib/wizardFieldHighlight';
import WizardProgressBar from './WizardProgressBar';
import WizardSidebar from './WizardSidebar';
import { OutputSelectionScreen } from './OutputSelectionScreen';
import { generateDocumentsWithProgress } from '../../lib/project-studio/generators/index';
import type { OutputDocumentType, ProjectDocument, ProjectWizardData } from '../../types/project-studio';
import { useSaveDocument, useUpdateProject } from '../../hooks/queries/use-projects';

// Lazy step imports
import Step1 from './steps/Step1_Identity';
import Step2 from './steps/Step2_TypeScope';
import Step3 from './steps/Step3_SystemTechnology';
import Step4 from './steps/Step4_SafetyHazardous';
import Step5 from './steps/Step5_ProcessOperations';
import Step6 from './steps/Step6_TestingCommissioning';
import Step7 from './steps/Step7_DeliverablesStandards';
import Step8 from './steps/Step8_ReviewConfirm';

interface WizardModalProps {
  isOpen?: boolean;
  onClose: () => void;
  onProjectCreated: (projectId: string) => void;
  initialStep?: number;
  initialData?: Partial<ProjectWizardData>;
  editProjectId?: string;
}

type ModalView = 'wizard' | 'output-selection';

// ── Draft resume banner ──────────────────────────────────────────────────────

interface DraftBannerProps {
  onResume: () => void;
  onStartFresh: () => void;
}

const DraftBanner: React.FC<DraftBannerProps> = ({ onResume, onStartFresh }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      padding: '10px 24px',
      background: 'rgba(255, 107, 53, 0.1)',
      borderBottom: '1px solid rgba(255, 107, 53, 0.2)',
      flexShrink: 0,
    }}
  >
    <AlertTriangle size={14} color="#ff6b35" />
    <span style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', flex: 1 }}>
      You have a saved draft project.
    </span>
    <button
      onClick={onResume}
      style={{
        padding: '4px 14px',
        borderRadius: '6px',
        border: '1px solid #ff6b35',
        background: 'transparent',
        color: '#ff6b35',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer',
        outline: 'none',
      }}
    >
      Resume
    </button>
    <button
      onClick={onStartFresh}
      style={{
        padding: '4px 14px',
        borderRadius: '6px',
        border: '1px solid rgba(255,255,255,0.1)',
        background: 'transparent',
        color: 'var(--rover-text-secondary)',
        fontSize: '12px',
        cursor: 'pointer',
        outline: 'none',
      }}
    >
      Start Fresh
    </button>
  </div>
);

// ── AI Analysis banner ───────────────────────────────────────────────────────

interface AnalysisBannerProps {
  appliedFieldCount: number;
  onDismiss: () => void;
}

const AnalysisBanner: React.FC<AnalysisBannerProps> = ({ appliedFieldCount, onDismiss }) => (
  <div
    style={{
      display     : 'flex',
      alignItems  : 'center',
      gap         : '12px',
      padding     : '10px 24px',
      background  : 'linear-gradient(90deg, rgba(168,85,247,0.12), rgba(255,107,53,0.10))',
      borderBottom: '1px solid rgba(168,85,247,0.2)',
      flexShrink  : 0,
    }}
  >
    <Sparkles size={14} color="#a855f7" />
    <span style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', flex: 1 }}>
      <strong style={{ color: '#a855f7' }}>AI auto-filled {appliedFieldCount} field{appliedFieldCount === 1 ? '' : 's'}</strong> based on your project description and uploaded documents — review each step and adjust as needed.
    </span>
    <button
      onClick={onDismiss}
      title="Dismiss"
      style={{
        width: 24, height: 24, borderRadius: '50%',
        border: 'none', background: 'transparent',
        color: 'var(--rover-text-tertiary)', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <X size={12} />
    </button>
  </div>
);

// ── AI Analysis loading overlay ──────────────────────────────────────────────

const AnalysisOverlay: React.FC = () => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 70,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(0,0,0,0.65)',
      backdropFilter: 'blur(4px)',
    }}
  >
    <div
      style={{
        background: '#1a1a1a',
        border: '1px solid rgba(168,85,247,0.3)',
        borderRadius: '20px',
        padding: '32px 40px',
        textAlign: 'center',
        maxWidth: '380px',
        boxShadow: '0 20px 60px rgba(168,85,247,0.15)',
      }}
    >
      <div
        style={{
          width: 56, height: 56, borderRadius: '50%',
          background: 'linear-gradient(135deg, rgba(168,85,247,0.2), rgba(255,107,53,0.15))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px',
        }}
      >
        <Loader2 size={26} className="animate-spin" color="#a855f7" />
      </div>
      <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--rover-text)', margin: '0 0 8px' }}>
        Analyzing your project…
      </h3>
      <p style={{ fontSize: '13px', color: 'var(--rover-text-secondary)', margin: 0, lineHeight: 1.6 }}>
        Reading your description and reference documents to pre-fill the next steps.
        This usually takes 10–30 seconds.
      </p>
    </div>
  </div>
);

// ── Close confirm dialog ─────────────────────────────────────────────────────

interface CloseConfirmProps {
  onConfirm: () => void;
  onCancel: () => void;
  isSaving?: boolean;
}

const CloseConfirmDialog: React.FC<CloseConfirmProps> = ({ onConfirm, onCancel, isSaving = false }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 60,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(0,0,0,0.7)',
    }}
    onClick={(e) => e.stopPropagation()}
  >
    <div
      style={{
        background: '#1a1a1a',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '16px',
        padding: '28px 32px',
        maxWidth: '400px',
        width: '100%',
        margin: '0 16px',
      }}
    >
      <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--rover-text)', margin: '0 0 10px' }}>
        Save and close?
      </h3>
      <p style={{ fontSize: '13px', color: 'var(--rover-text-secondary)', margin: '0 0 24px', lineHeight: '1.6' }}>
        Your progress will be saved as a draft. You can resume it next time you open the wizard.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        <button
          onClick={onCancel}
          disabled={isSaving}
          style={{
            padding: '9px 20px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.1)',
            background: 'transparent',
            color: 'var(--rover-text-secondary)',
            fontSize: '13px',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.5 : 1,
            outline: 'none',
          }}
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={isSaving}
          style={{
            padding: '9px 20px',
            borderRadius: '8px',
            border: 'none',
            background: '#ff6b35',
            color: '#fff',
            fontSize: '13px',
            fontWeight: 600,
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.8 : 1,
            outline: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {isSaving && <Loader2 size={14} className="animate-spin" />}
          {isSaving ? 'Saving…' : 'Save & Close'}
        </button>
      </div>
    </div>
  </div>
);

// ── Step header ──────────────────────────────────────────────────────────────

const STEP_TITLES = [
  'Project Identity',
  'Type & Scope',
  'System & Technology',
  'Safety & Hazardous',
  'Process & Operations',
  'Testing & Commissioning',
  'Deliverables & Standards',
  'Review & Confirm',
];

const STEP_SUBTITLES = [
  'Enter basic project information and client details.',
  'Define the project type, scope, industry, and phase.',
  'Specify PLC/SCADA platforms, protocols, and I/O details.',
  'Define safety classification, hazardous areas, and SIL requirements.',
  'Describe process operations, modes, alarms, and control strategy.',
  'Specify FAT, SAT, commissioning, and training requirements.',
  'Define documentation standards, formats, and deliverable requirements.',
  'Review all entered information before generating documents.',
];

// ── Main WizardModal component ───────────────────────────────────────────────

export function WizardModal({
  isOpen = true,
  onClose,
  onProjectCreated,
  initialStep = 1,
  initialData,
  editProjectId,
}: WizardModalProps) {
  const wizard = useProjectWizard({ editProjectId });
  const {
    state, goToStep, nextStep, prevStep, updateField, isStepValid,
    submitWizard, flushDraftSave, resetWizard, selectedOutputs, toggleOutputSelection, unlockedOutputs,
    analysisStatus, analysisAppliedFields, runAnalysis, analysisHasRun,
    dismissAnalysisBanner, showAnalysisBanner,
  } = wizard;

  // Supabase persistence for generated docs + the parent project update.
  const saveDocumentMutation  = useSaveDocument();
  const updateProjectMutation = useUpdateProject();

  const [view, setView] = useState<ModalView>('wizard');
  const [showDraftBanner, setShowDraftBanner] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [isSavingClose, setIsSavingClose] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>>(new Map());
  const [docProgress,      setDocProgress]      = useState<Map<OutputDocumentType, number>>(new Map());
  const [isGenerating, setIsGenerating] = useState(false);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const contentScrollRef = React.useRef<HTMLDivElement>(null);

  // Scroll content to top whenever step changes
  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [state.currentStep]);

  // Listen for highlight requests (fired when user clicks an optional doc on Step 8)
  useEffect(() => {
    return subscribeToHighlights((fieldKey) => blinkField(fieldKey));
  }, []);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Check for draft / load edit data on mount
  useEffect(() => {
    if (initialData) {
      // Editing an existing project — load its data directly, skip draft banner
      Object.entries(initialData).forEach(([field, value]) => {
        updateField(field as keyof ProjectWizardData, value);
      });
    } else if (hasDraft()) {
      setShowDraftBanner(true);
    }
    if (initialStep && initialStep !== state.currentStep) {
      goToStep(initialStep);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const hasData = useCallback(() => {
    const d = state.projectData;
    return (
      d.projectName.trim().length > 0 ||
      d.clientName.trim().length > 0 ||
      d.projectDescription.trim().length > 0 ||
      d.projectScope.length > 0
    );
  }, [state.projectData]);

  const handleClose = useCallback(() => {
    if (hasData()) {
      setShowCloseConfirm(true);
    } else {
      onClose();
    }
  }, [hasData, onClose]);

  const handleConfirmClose = useCallback(async () => {
    if (isSavingClose) return;
    setIsSavingClose(true);
    try {
      // Flush the debounced auto-save and AWAIT the Supabase write so the
      // dashboard (which refetches on mode change) only ever shows the
      // project after it has been persisted.
      await flushDraftSave(state.projectData);
    } catch (err) {
      console.warn('[wizard] save & close failed:', err);
    } finally {
      setIsSavingClose(false);
      setShowCloseConfirm(false);
      onClose();
    }
  }, [isSavingClose, flushDraftSave, state.projectData, onClose]);

  const handleResumeDraft = useCallback(() => {
    setShowDraftBanner(false);
    // Draft already loaded in wizard hook on mount
  }, []);

  const handleStartFresh = useCallback(() => {
    resetWizard();
    setShowDraftBanner(false);
  }, [resetWizard]);

  const handleNext = useCallback(async () => {
    if (state.currentStep === 8) {
      // Move to output selection — auto-select all required (unlocked) docs
      // so the Generate button is immediately reachable
      const requiredIds = unlockedOutputs.filter((d) => d.unlocked).map((d) => d.id);
      if (selectedOutputs.length === 0 && requiredIds.length > 0) {
        requiredIds.forEach((id) => toggleOutputSelection(id));
      }
      setView('output-selection');
      return;
    }

    // ✨ Trigger AI analysis on Step 1 → Step 2 transition (one-shot per session)
    if (state.currentStep === 1 && !analysisHasRun) {
      const hasDescription = state.projectData.projectDescription.trim().length >= 30;
      const hasDocs        = (state.projectData.projectDocuments?.length ?? 0) > 0;
      if (hasDescription || hasDocs) {
        await runAnalysis();
      } else if (!hasDocs) {
        pushSuggestion({
          id    : 'no-reference-docs',
          title : 'Upload reference documents for better results',
          detail: 'You have not attached any project files (RFP, P&IDs, datasheets). Uploading them lets the AI auto-fill subsequent wizard steps and produce more project-specific generated documents.',
          fix   : 'Go back to Step 1 and use the “Reference Documents” uploader.',
        });
      }
    }

    nextStep();
  }, [
    state.currentStep, nextStep, analysisHasRun, runAnalysis,
    state.projectData.projectDescription, state.projectData.projectDocuments,
    unlockedOutputs, selectedOutputs, toggleOutputSelection,
  ]);

  const handleBack = useCallback(() => {
    if (view === 'output-selection') {
      setView('wizard');
      goToStep(8);
    } else {
      prevStep();
    }
  }, [view, prevStep, goToStep]);

  const handleSubmitAndGenerate = useCallback(async () => {
    if (selectedOutputs.length === 0) return;

    // Submit wizard to get project ID (or reuse edit project id)
    let pid = projectId ?? editProjectId ?? null;
    if (!pid) {
      try {
        pid = await submitWizard();
        setProjectId(pid);
      } catch {
        return;
      }
    } else {
      setProjectId(pid);
    }

    // Initialise status map
    const initialStatus = new Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>();
    selectedOutputs.forEach((id) => initialStatus.set(id, 'pending'));
    setGenerationStatus(new Map(initialStatus));
    setIsGenerating(true);

    let generatedDocs: ProjectDocument[] = [];

    try {
      generatedDocs = await generateDocumentsWithProgress(
        pid,
        selectedOutputs,
        state.projectData,
        // onStatusChange — fires before (generating) and after (complete/error) each doc
        (docType, status) => {
          setGenerationStatus((prev) => {
            const next = new Map(prev);
            next.set(docType, status);
            return next;
          });
        },
        // onDocProgress — fires with real token-based 0-100 progress while streaming
        (docType, pct) => {
          setDocProgress((prev) => {
            const next = new Map(prev);
            next.set(docType, pct);
            return next;
          });
        },
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      // Mark anything still in-flight as error
      setGenerationStatus((prev) => {
        const next = new Map(prev);
        next.forEach((v, k) => {
          if (v === 'pending' || v === 'generating') next.set(k, 'error');
        });
        return next;
      });
      pushError({
        title : 'Document generation failed',
        detail: errMsg,
        fix   : 'Check that the backend is reachable (API status pill, top-center) and that ANTHROPIC_API_KEY is set in backend/.env. Then click Re-check.',
        fixAction: () => handleSubmitAndGenerate(),
      });
    } finally {
      // Save each finished doc to Supabase (the mutation handles JWT auth +
      // ownership check). If a single doc save fails, the others still land.
      if (pid) {
        for (const doc of generatedDocs) {
          if (doc.status === 'complete') {
            saveDocumentMutation.mutate({ projectId: pid, doc });
          }
        }
      }
      setIsGenerating(false);

      // Update the project's generatedCount + status via PATCH
      if (pid) {
        updateProjectMutation.mutate({
          id: pid,
          patch: {
            generatedCount: generatedDocs.length,
            status: 'complete',
          },
        });
        // Notify parent after a short delay so user sees completion state
        setTimeout(() => onProjectCreated(pid!), 1500);
      }
    }
  }, [selectedOutputs, projectId, submitWizard, state.projectData, onProjectCreated, saveDocumentMutation, updateProjectMutation]);

  if (!isOpen) return null;

  const currentStepIndex = state.currentStep - 1;
  const stepTitle = STEP_TITLES[currentStepIndex] ?? '';
  const stepSubtitle = STEP_SUBTITLES[currentStepIndex] ?? '';

  // Render the current step
  const renderStep = () => {
    const props = { data: state.projectData, updateField };
    switch (state.currentStep) {
      case 1: return <Step1 {...props} />;
      case 2: return <Step2 {...props} />;
      case 3: return <Step3 {...props} />;
      case 4: return <Step4 {...props} />;
      case 5: return <Step5 {...props} />;
      case 6: return <Step6 {...props} />;
      case 7: return <Step7 {...props} />;
      case 8: return (
        <Step8
          {...props}
          onEditStep={(step) => goToStep(step)}
          unlockedOutputs={unlockedOutputs}
        />
      );
      default: return null;
    }
  };

  return (
    <>
      {/* Full-screen overlay */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          background: 'rgba(0,0,0,0.85)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Inner container */}
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            width: '100%',
            height: '100%',
            overflow: 'hidden',
          }}
        >
          {/* ── Sidebar (desktop) / Step indicator (mobile) ── */}
          {isMobile ? (
            <div
              style={{
                flexShrink: 0,
                background: '#0a0a0a',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                padding: '12px 16px',
                overflowX: 'auto',
                display: 'flex',
                gap: '4px',
                alignItems: 'center',
              }}
            >
              {Array.from({ length: 8 }, (_, i) => {
                const stepNum = i + 1;
                const isActive = state.currentStep === stepNum;
                const isCompleted = state.completedSteps.includes(stepNum);
                return (
                  <button
                    key={stepNum}
                    onClick={() => (isActive || isCompleted) && goToStep(stepNum)}
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      border: isActive
                        ? '2px solid #ff6b35'
                        : isCompleted
                        ? '2px solid #30d158'
                        : '2px solid rgba(255,255,255,0.1)',
                      background: isActive
                        ? 'rgba(255,107,53,0.2)'
                        : isCompleted
                        ? 'rgba(48,209,88,0.15)'
                        : 'transparent',
                      color: isActive ? '#ff6b35' : isCompleted ? '#30d158' : 'var(--rover-text-tertiary)',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: isActive || isCompleted ? 'pointer' : 'default',
                      outline: 'none',
                      flexShrink: 0,
                      transition: 'all 0.15s',
                    }}
                  >
                    {stepNum}
                  </button>
                );
              })}
            </div>
          ) : (
            <WizardSidebar
              currentStep={state.currentStep}
              completedSteps={state.completedSteps}
              onGoToStep={goToStep}
            />
          )}

          {/* ── Main content area ── */}
          <div
            style={{
              flex: 1,
              background: '#0f0f0f',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              minWidth: 0,
            }}
          >
            {/* Top bar: progress + close */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0,
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              {view === 'wizard' ? (
                <div style={{ flex: 1 }}>
                  <WizardProgressBar
                    currentStep={state.currentStep}
                    totalSteps={state.totalSteps}
                    completedSteps={state.completedSteps}
                  />
                </div>
              ) : (
                <div style={{ flex: 1, height: '48px', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', color: 'var(--rover-text-secondary)', fontWeight: 500 }}>
                    Output Selection
                  </span>
                </div>
              )}

              {/* Close button */}
              <button
                onClick={handleClose}
                style={{
                  width: '48px',
                  height: '48px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'none',
                  border: 'none',
                  borderLeft: '1px solid rgba(255,255,255,0.06)',
                  color: 'var(--rover-text-secondary)',
                  cursor: 'pointer',
                  outline: 'none',
                  flexShrink: 0,
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text)')}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--rover-text-secondary)')}
              >
                <X size={16} />
              </button>
            </div>

            {/* Draft banner */}
            {showDraftBanner && view === 'wizard' && (
              <DraftBanner onResume={handleResumeDraft} onStartFresh={handleStartFresh} />
            )}

            {/* AI analysis banner — shown on steps 2-7 after analysis applied fields */}
            {showAnalysisBanner && view === 'wizard' && state.currentStep >= 2 && state.currentStep <= 7 && (
              <AnalysisBanner
                appliedFieldCount={analysisAppliedFields.length}
                onDismiss={dismissAnalysisBanner}
              />
            )}

            {/* Content */}
            {view === 'wizard' ? (
              <>
                {/* Step header */}
                <div
                  style={{
                    padding: '24px 32px 20px',
                    flexShrink: 0,
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <h2
                    style={{
                      fontSize: isMobile ? '18px' : '22px',
                      fontWeight: 700,
                      color: 'var(--rover-text)',
                      margin: '0 0 6px',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {stepTitle}
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--rover-text-secondary)', margin: 0 }}>
                    {stepSubtitle}
                  </p>
                </div>

                {/* Step content - scrollable */}
                <div
                  ref={contentScrollRef}
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: isMobile ? '20px 16px' : '28px 32px',
                  }}
                >
                  {renderStep()}
                </div>

                {/* Navigation footer */}
                <div
                  style={{
                    flexShrink: 0,
                    padding: isMobile ? '16px' : '20px 32px',
                    borderTop: '1px solid rgba(255,255,255,0.06)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    background: '#0f0f0f',
                  }}
                >
                  {/* Back */}
                  <button
                    onClick={handleBack}
                    disabled={state.currentStep === 1 && view === 'wizard'}
                    style={{
                      padding: '10px 22px',
                      borderRadius: '9px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      background: 'transparent',
                      color: (state.currentStep === 1 && view === 'wizard') ? 'var(--rover-text-tertiary)' : 'var(--rover-text-secondary)',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: (state.currentStep === 1 && view === 'wizard') ? 'not-allowed' : 'pointer',
                      outline: 'none',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      if (state.currentStep !== 1)
                        (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.25)';
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)';
                    }}
                  >
                    ← Back
                  </button>

                  {/* Step counter (desktop) */}
                  {!isMobile && (
                    <span style={{ fontSize: '12px', color: 'var(--rover-text-tertiary)' }}>
                      {state.currentStep} / {state.totalSteps}
                    </span>
                  )}

                  {/* Next / Create */}
                  <button
                    onClick={handleNext}
                    disabled={!isStepValid(state.currentStep)}
                    style={{
                      padding: '10px 26px',
                      borderRadius: '9px',
                      border: 'none',
                      background: isStepValid(state.currentStep) ? '#ff6b35' : 'rgba(255,107,53,0.25)',
                      color: isStepValid(state.currentStep) ? '#fff' : 'rgba(255,255,255,0.3)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: isStepValid(state.currentStep) ? 'pointer' : 'not-allowed',
                      outline: 'none',
                      transition: 'all 0.2s',
                      boxShadow: isStepValid(state.currentStep) ? '0 4px 16px rgba(255,107,53,0.3)' : 'none',
                    }}
                    onMouseEnter={(e) => {
                      if (isStepValid(state.currentStep))
                        (e.currentTarget as HTMLButtonElement).style.background = '#ff8555';
                    }}
                    onMouseLeave={(e) => {
                      if (isStepValid(state.currentStep))
                        (e.currentTarget as HTMLButtonElement).style.background = '#ff6b35';
                    }}
                  >
                    {state.currentStep === 8 ? 'Select Outputs →' : 'Next →'}
                  </button>
                </div>
              </>
            ) : (
              /* Output selection view */
              <OutputSelectionScreen
                projectData={state.projectData}
                unlockedOutputs={unlockedOutputs.filter((d) => d.unlocked)}
                lockedOutputs={unlockedOutputs.filter((d) => !d.unlocked)}
                selectedOutputs={selectedOutputs}
                onToggleOutput={toggleOutputSelection}
                onGenerate={handleSubmitAndGenerate}
                onBackToEdit={(step) => {
                  setView('wizard');
                  goToStep(step ?? 8);
                }}
                generationStatus={generationStatus}
                docProgress={docProgress}
                isGenerating={isGenerating}
                onGenerationComplete={() => {
                  if (projectId) onProjectCreated(projectId);
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Close confirm dialog */}
      {showCloseConfirm && (
        <CloseConfirmDialog
          onConfirm={handleConfirmClose}
          onCancel={() => setShowCloseConfirm(false)}
          isSaving={isSavingClose}
        />
      )}

      {/* AI analysis loading overlay */}
      {analysisStatus === 'analyzing' && <AnalysisOverlay />}
    </>
  );
}
