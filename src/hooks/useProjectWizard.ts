// ============================================================
// PROJECT STUDIO — useProjectWizard custom hook
// Manages all wizard state, persistence, validation, and submit.
// ============================================================

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import {
  defaultWizardData,
  type ProjectWizardData,
  type WizardState,
  type OutputDocument,
  type OutputDocumentType,
  type Project,  // used in projectPatch typing inside submitWizard
} from '../types/project-studio';

import { analyzeProject, isFieldEmpty } from '../lib/project-studio/projectAnalyzer';
import type { ProjectAnalysisResult } from '../lib/project-studio/projectAnalyzer';
import { pushSuggestion } from '../lib/notifications';
import { useCreateProject, useProjects, useUpdateProject } from './queries/use-projects';
import { fetchUnlockedOutputs, useUnlockedOutputs } from './queries/use-unlocked-outputs';

// ---------------------------------------------------------------
// Constants
// ---------------------------------------------------------------

const DRAFT_KEY = 'rover-iq-wizard-draft';
const TOTAL_STEPS = 8 as const;
// localStorage write: every 500ms (snappy local cache)
const LOCAL_DEBOUNCE_MS = 500;
// Supabase write: every 2s — fewer round-trips, race window narrower, and
// Anthropic-level rate limits are well-respected even with continuous typing.
const SUPABASE_DEBOUNCE_MS = 2000;

// ---------------------------------------------------------------
// Standalone helpers (exported utilities)
// ---------------------------------------------------------------

/** Returns true when a wizard draft exists in localStorage. */
export function hasDraft(): boolean {
  try {
    return localStorage.getItem(DRAFT_KEY) !== null;
  } catch {
    return false;
  }
}

/** Loads and parses the wizard draft from localStorage. */
export function loadDraft(): Partial<ProjectWizardData> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<ProjectWizardData>;
  } catch {
    return {};
  }
}

// (generateId was used to mint client-side project IDs. Supabase now mints
// UUIDs server-side via gen_random_uuid(), so we no longer need this.)

// ---------------------------------------------------------------
// Initial wizard state builder
// ---------------------------------------------------------------
function buildInitialState(): WizardState {
  const draft = loadDraft();
  const projectData: ProjectWizardData = { ...defaultWizardData, ...draft };

  return {
    currentStep: 1,
    totalSteps: TOTAL_STEPS,
    completedSteps: [],
    projectData,
    isSubmitting: false,
    draftProjectId: null,
  };
}

// ---------------------------------------------------------------
// Step validation
// ---------------------------------------------------------------

function validateStep(step: number, data: ProjectWizardData): boolean {
  switch (step) {
    case 1:
      return (
        data.projectName.trim().length > 0 &&
        data.clientName.trim().length > 0 &&
        data.companyName.trim().length > 0 &&
        data.projectCity.trim().length > 0 &&
        data.projectCountry.trim().length > 0 &&
        data.projectDescription.trim().length >= 30
      );

    case 2:
      return (
        data.projectType !== '' &&
        data.projectScope.length > 0 &&
        data.industry !== '' &&
        data.projectPhase !== ''
      );

    case 3:
      return (
        data.plcPlatforms.length > 0 &&
        data.controlPanelRequired !== null
      );

    case 4:
      return (
        data.safetyClassification !== '' &&
        data.hazardousAreaPresent !== null &&
        data.esdRequired !== null
      );

    case 5:
      return (
        data.operatingModes.length > 0 &&
        data.alarmManagement !== null
      );

    case 6:
      return (
        data.fatRequired !== null &&
        data.satRequired !== null &&
        data.loopChecks !== null &&
        data.omManualRequired !== null
      );

    case 7:
      return (
        data.deliverableFormats.length > 0 &&
        data.language !== '' &&
        data.units !== ''
      );

    case 8:
      // Review step — always valid
      return true;

    default:
      return false;
  }
}

// ---------------------------------------------------------------
// Hook return type
// ---------------------------------------------------------------

export type AnalysisStatus = 'idle' | 'analyzing' | 'done' | 'error';

export interface UseProjectWizardOptions {
  /** If set, the wizard updates this existing project row instead of creating
   *  a new one. Used by the "Edit project" flow. */
  editProjectId?: string;
}

export interface UseProjectWizard {
  state: WizardState;
  goToStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  updateField: (field: keyof ProjectWizardData, value: unknown) => void;
  isStepValid: (step: number) => boolean;
  submitWizard: () => Promise<string>;
  /** Flush any pending debounced save and await the Supabase round-trip.
   *  Use before closing the wizard so the dashboard shows fresh data. */
  flushDraftSave: (data: ProjectWizardData) => Promise<string | null>;
  resetWizard: () => void;
  selectedOutputs: OutputDocumentType[];
  toggleOutputSelection: (outputId: OutputDocumentType) => void;
  unlockedOutputs: OutputDocument[];
  // ── AI analysis ────────────────────────────────────────────
  analysisStatus: AnalysisStatus;
  analysisAppliedFields: string[];
  /** Run AI analysis of description + uploaded docs and apply suggestions to empty fields. */
  runAnalysis: () => Promise<void>;
  /** Whether analysis has been completed at least once for the current input set. */
  analysisHasRun: boolean;
  dismissAnalysisBanner: () => void;
  showAnalysisBanner: boolean;
}

// ---------------------------------------------------------------
// Hook implementation
// ---------------------------------------------------------------

export function useProjectWizard(options: UseProjectWizardOptions = {}): UseProjectWizard {
  const { editProjectId } = options;

  // Mutations + projects-list query for Supabase-backed draft sync.
  const createProjectMutation = useCreateProject();
  const updateProjectMutation = useUpdateProject();
  const { data: allProjects } = useProjects();

  const [state, setState] = useState<WizardState>(buildInitialState);

  // Track selected output documents independently of the wizard steps
  const [selectedOutputs, setSelectedOutputs] = useState<OutputDocumentType[]>([]);

  // ── AI Analysis state ──────────────────────────────────────────────────────
  const [analysisStatus,        setAnalysisStatus]        = useState<AnalysisStatus>('idle');
  const [analysisAppliedFields, setAnalysisAppliedFields] = useState<string[]>([]);
  const [analysisHasRun,        setAnalysisHasRun]        = useState<boolean>(false);
  const [showAnalysisBanner,    setShowAnalysisBanner]    = useState<boolean>(false);

  // Two debounce timers — one for localStorage (fast), one for Supabase (slow).
  const localTimerRef    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supabaseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mirror of state.draftProjectId — refs so the async timer callback always
  // sees the latest value without re-creating the callback closure.
  const draftIdRef          = useRef<string | null>(null);
  const supabaseSaveInFlight = useRef<boolean>(false);
  const supabaseLoadedRef   = useRef<boolean>(false);

  // On mount: seed the draft id.
  // - Edit flow: caller passed an explicit `editProjectId` — bind to it so
  //   every auto-save UPDATES that row instead of creating a duplicate.
  // - New flow: fall back to the user's latest Supabase draft (lets you open
  //   the wizard on day 2 from a different browser and resume).
  // Runs ONCE per session.
  useEffect(() => {
    if (supabaseLoadedRef.current) return;
    if (editProjectId) {
      draftIdRef.current = editProjectId;
      setState((prev) => ({ ...prev, draftProjectId: editProjectId }));
      supabaseLoadedRef.current = true;
      return;
    }
    if (!allProjects) return;
    const latestDraft = allProjects
      .filter((p) => p.status === 'draft')
      .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1))[0];
    if (latestDraft) {
      setState((prev) => ({
        ...prev,
        projectData: { ...defaultWizardData, ...(latestDraft.wizardData as Partial<ProjectWizardData>) },
        draftProjectId: latestDraft.id,
      }));
      draftIdRef.current = latestDraft.id;
    }
    supabaseLoadedRef.current = true;
  }, [allProjects, editProjectId]);

  // ---------------------------------------------------------------
  // Derived: unlocked outputs — evaluated server-side (authoritative).
  // The hook debounces wizard data so rapid typing doesn't spam the API.
  // ---------------------------------------------------------------
  const { data: unlockedOutputsData } = useUnlockedOutputs(state.projectData);
  const unlockedOutputs: OutputDocument[] = unlockedOutputsData ?? [];

  // ---------------------------------------------------------------
  // Derived: completedSteps — recomputed whenever projectData changes
  // ---------------------------------------------------------------
  const completedSteps = useMemo<number[]>(() => {
    const result: number[] = [];
    for (let s = 1; s <= TOTAL_STEPS; s++) {
      if (validateStep(s, state.projectData)) {
        result.push(s);
      }
    }
    return result;
  }, [state.projectData]);

  // Keep completedSteps in sync inside state
  useEffect(() => {
    setState((prev) => ({ ...prev, completedSteps }));
  }, [completedSteps]);

  // ---------------------------------------------------------------
  // Persist draft (debounced) — to BOTH localStorage (fast, in-session)
  // AND Supabase (cross-device). The two timers run independently so the
  // local cache stays snappy while the cloud sync happens on a longer
  // cadence to avoid API spam.
  // ---------------------------------------------------------------

  // Underlying Supabase write — extracted so flushDraftSave() can call it
  // synchronously when the user clicks Save & Close, without waiting on the
  // 2-second debounce timer.
  const doSupabaseSave = useCallback(async (data: ProjectWizardData): Promise<string | null> => {
    if (supabaseSaveInFlight.current) return draftIdRef.current;
    supabaseSaveInFlight.current = true;
    try {
      const patch: Partial<Project> = {
        name: data.projectName || 'Untitled draft',
        referenceTag: data.referenceTag || undefined,
        clientName: data.clientName || '',
        wizardData: data,
      };
      if (draftIdRef.current) {
        // Editing an existing row — DO NOT touch status, otherwise a
        // 'complete' project would be downgraded to 'draft' on each keystroke.
        await updateProjectMutation.mutateAsync({ id: draftIdRef.current, patch });
        return draftIdRef.current;
      } else {
        // Brand-new auto-save — only here do we mark status='draft'.
        const created = await createProjectMutation.mutateAsync({ ...patch, status: 'draft' });
        draftIdRef.current = created.id;
        setState((prev) => ({ ...prev, draftProjectId: created.id }));
        return created.id;
      }
    } catch (err) {
      console.warn('[wizard] draft Supabase sync failed:', err);
      return draftIdRef.current;
    } finally {
      supabaseSaveInFlight.current = false;
    }
  }, [createProjectMutation, updateProjectMutation]);

  const scheduleDraftSave = useCallback((data: ProjectWizardData) => {
    // Fast local cache
    if (localTimerRef.current !== null) clearTimeout(localTimerRef.current);
    localTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
      } catch {
        // localStorage unavailable — silently ignore
      }
    }, LOCAL_DEBOUNCE_MS);

    // Cross-device Supabase sync
    if (supabaseTimerRef.current !== null) clearTimeout(supabaseTimerRef.current);
    supabaseTimerRef.current = setTimeout(() => { void doSupabaseSave(data); }, SUPABASE_DEBOUNCE_MS);
  }, [doSupabaseSave]);

  // Flush pending debounced saves immediately. Awaits the Supabase write
  // so the caller can be sure the row exists / is up to date before
  // transitioning the UI (e.g. dashboard refetch on Save & Close).
  const flushDraftSave = useCallback(async (data: ProjectWizardData): Promise<string | null> => {
    if (localTimerRef.current !== null) {
      clearTimeout(localTimerRef.current);
      localTimerRef.current = null;
    }
    if (supabaseTimerRef.current !== null) {
      clearTimeout(supabaseTimerRef.current);
      supabaseTimerRef.current = null;
    }
    // Write localStorage synchronously so a follow-up "Resume draft" sees it.
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch { /* ignore */ }
    // Then await the Supabase round-trip.
    return await doSupabaseSave(data);
  }, [doSupabaseSave]);

  // ---------------------------------------------------------------
  // AI Project Analysis
  // ---------------------------------------------------------------

  /**
   * Apply analysis result to wizard data, but only for fields that are
   * still empty. This prevents the AI from overwriting user-entered values.
   * Returns the list of field names that were actually applied.
   */
  const applyAnalysisToData = useCallback(
    (suggestion: ProjectAnalysisResult, data: ProjectWizardData): { merged: ProjectWizardData; appliedFields: string[] } => {
      const merged: ProjectWizardData = { ...data };
      const applied: string[] = [];

      for (const [key, value] of Object.entries(suggestion)) {
        if (!(key in defaultWizardData)) continue;          // unknown field
        const k = key as keyof ProjectWizardData;
        if (!isFieldEmpty(merged[k])) continue;              // user already filled it

        // Special-case: fieldInstrumentList rows need stable ids
        if (k === 'fieldInstrumentList' && Array.isArray(value)) {
          const rows = (value as Array<Record<string, unknown>>).map((r) => ({
            id          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            // Accept new schema (modelNumber/brand) or legacy schema (device/deviceType)
            modelNumber : String(r.modelNumber ?? r.device ?? ''),
            brand       : String(r.brand ?? r.deviceType ?? ''),
            ioType      : (r.ioType as string) ?? '',
            rating      : String(r.rating ?? ''),
            comm        : String(r.comm ?? ''),
            quantity    : Math.max(1, parseInt(String(r.quantity ?? 1), 10) || 1),
          }));
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (merged as any)[k] = rows;
          applied.push(key);
          continue;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (merged as any)[k] = value;
        applied.push(key);
      }

      return { merged, appliedFields: applied };
    },
    [],
  );

  const runAnalysis = useCallback(async (): Promise<void> => {
    const description = state.projectData.projectDescription;
    const docs        = state.projectData.projectDocuments ?? [];

    // Need at least a meaningful description or one uploaded doc
    if (description.trim().length < 30 && docs.length === 0) {
      return;
    }

    setAnalysisStatus('analyzing');

    try {
      const suggestion = await analyzeProject(description, docs);

      setState((prev) => {
        const { merged, appliedFields } = applyAnalysisToData(suggestion, prev.projectData);
        if (appliedFields.length > 0) {
          setAnalysisAppliedFields(appliedFields);
          setShowAnalysisBanner(true);
          scheduleDraftSave(merged);
          return { ...prev, projectData: merged };
        }
        return prev;
      });

      // Emit a suggestion if the field instrument list is empty
      if ((suggestion.fieldInstrumentList?.length ?? 0) === 0 && (description?.length ?? 0) > 0) {
        pushSuggestion({
          id    : 'no-instruments-detected',
          title : 'No field instruments detected',
          detail: 'The AI could not identify a clear instrument list from the description and uploaded documents. Add devices manually in Step 3 (Field Instruments) to get more accurate I/O lists, BOQ, and wiring schedules.',
        });
      }

      setAnalysisStatus('done');
      setAnalysisHasRun(true);
    } catch (err) {
      console.warn('[useProjectWizard] runAnalysis failed', err);
      setAnalysisStatus('error');
      setAnalysisHasRun(true);
    }
  }, [state.projectData.projectDescription, state.projectData.projectDocuments, applyAnalysisToData, scheduleDraftSave]);

  const dismissAnalysisBanner = useCallback(() => setShowAnalysisBanner(false), []);

  // ---------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------

  const goToStep = useCallback((step: number) => {
    if (step < 1 || step > TOTAL_STEPS) return;
    setState((prev) => ({ ...prev, currentStep: step }));
  }, []);

  const nextStep = useCallback(() => {
    setState((prev) => {
      if (prev.currentStep >= TOTAL_STEPS) return prev;
      return { ...prev, currentStep: prev.currentStep + 1 };
    });
  }, []);

  const prevStep = useCallback(() => {
    setState((prev) => {
      if (prev.currentStep <= 1) return prev;
      return { ...prev, currentStep: prev.currentStep - 1 };
    });
  }, []);

  // ---------------------------------------------------------------
  // Field update
  // ---------------------------------------------------------------

  const updateField = useCallback(
    (field: keyof ProjectWizardData, value: unknown) => {
      setState((prev) => {
        const updatedData: ProjectWizardData = {
          ...prev.projectData,
          [field]: value,
        };
        scheduleDraftSave(updatedData);
        return { ...prev, projectData: updatedData };
      });
    },
    [scheduleDraftSave],
  );

  // ---------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------

  const isStepValid = useCallback(
    (step: number): boolean => validateStep(step, state.projectData),
    [state.projectData],
  );

  // ---------------------------------------------------------------
  // Output selection toggle
  // ---------------------------------------------------------------

  const toggleOutputSelection = useCallback((outputId: OutputDocumentType) => {
    setSelectedOutputs((prev) =>
      prev.includes(outputId)
        ? prev.filter((id) => id !== outputId)
        : [...prev, outputId],
    );
  }, []);

  // ---------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------

  const submitWizard = useCallback(async (): Promise<string> => {
    setState((prev) => ({ ...prev, isSubmitting: true }));

    try {
      const unlockedIds = (await fetchUnlockedOutputs(state.projectData))
        .filter((doc) => doc.unlocked)
        .map((doc) => doc.id);

      // Build the payload the backend expects (snake_case mapping happens
      // inside the mutation's projectToPatchPayload helper).
      const projectPatch: Partial<Project> = {
        name: state.projectData.projectName || 'Untitled project',
        referenceTag: state.projectData.referenceTag || undefined,
        clientName: state.projectData.clientName,
        status: 'in_progress',
        wizardData: state.projectData,
        selectedOutputs,
        generatedCount: 0,
        totalUnlocked: unlockedIds.length,
      };

      // If a Supabase draft already exists (auto-save created one), promote
      // it to 'in_progress' instead of creating a duplicate row.
      let projectId: string;
      if (draftIdRef.current) {
        const updated = await updateProjectMutation.mutateAsync({
          id: draftIdRef.current,
          patch: projectPatch,
        });
        projectId = updated.id;
      } else {
        const created = await createProjectMutation.mutateAsync(projectPatch);
        projectId = created.id;
      }

      // Clear the localStorage cache + cancel pending auto-saves
      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      if (localTimerRef.current !== null) {
        clearTimeout(localTimerRef.current);
        localTimerRef.current = null;
      }
      if (supabaseTimerRef.current !== null) {
        clearTimeout(supabaseTimerRef.current);
        supabaseTimerRef.current = null;
      }
      draftIdRef.current = null;

      setState((prev) => ({
        ...prev,
        isSubmitting: false,
        draftProjectId: projectId,
      }));

      return projectId;
    } catch (err) {
      setState((prev) => ({ ...prev, isSubmitting: false }));
      throw err;
    }
  }, [state.projectData, selectedOutputs, createProjectMutation, updateProjectMutation]);

  // ---------------------------------------------------------------
  // Reset
  // ---------------------------------------------------------------

  const resetWizard = useCallback(() => {
    // Cancel any pending draft saves
    if (localTimerRef.current !== null) {
      clearTimeout(localTimerRef.current);
      localTimerRef.current = null;
    }
    if (supabaseTimerRef.current !== null) {
      clearTimeout(supabaseTimerRef.current);
      supabaseTimerRef.current = null;
    }
    draftIdRef.current = null;

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    // Note: the Supabase draft row (if any) is NOT deleted — user can come
    // back later. To actively delete, call useDeleteProject() with the id.

    setSelectedOutputs([]);
    setAnalysisStatus('idle');
    setAnalysisAppliedFields([]);
    setAnalysisHasRun(false);
    setShowAnalysisBanner(false);
    setState({
      currentStep: 1,
      totalSteps: TOTAL_STEPS,
      completedSteps: [],
      projectData: { ...defaultWizardData },
      isSubmitting: false,
      draftProjectId: null,
    });
  }, []);

  // ---------------------------------------------------------------
  // Cleanup on unmount
  // ---------------------------------------------------------------
  useEffect(() => {
    return () => {
      if (localTimerRef.current !== null) clearTimeout(localTimerRef.current);
      if (supabaseTimerRef.current !== null) clearTimeout(supabaseTimerRef.current);
    };
  }, []);

  // ---------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------
  return {
    state,
    goToStep,
    nextStep,
    prevStep,
    updateField,
    isStepValid,
    submitWizard,
    flushDraftSave,
    resetWizard,
    selectedOutputs,
    toggleOutputSelection,
    unlockedOutputs,
    // AI analysis
    analysisStatus,
    analysisAppliedFields,
    runAnalysis,
    analysisHasRun,
    dismissAnalysisBanner,
    showAnalysisBanner,
  };
}
