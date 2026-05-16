import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectStudioDashboard } from './ProjectStudioDashboard';
import { WizardModal } from './WizardModal';
import { OutputSelectionScreen } from './OutputSelectionScreen';
import { generateDocumentsSequentially } from '../../lib/project-studio/generators/index';
import { useUnlockedOutputs } from '../../hooks/queries/use-unlocked-outputs';
import type { Project, ProjectWizardData, OutputDocumentType, ProjectDocument } from '../../types/project-studio';
import {
  useProjects,
  useUpdateProject,
  useSaveDocument,
} from '../../hooks/queries/use-projects';

type PageMode =
  | { type: 'dashboard' }
  | { type: 'new-wizard' }
  | { type: 'edit-wizard'; projectId: string; initialData: ProjectWizardData }
  | { type: 'reselect'; projectId: string };

export function ProjectStudioPage() {
  const navigate = useNavigate();
  const { data: projects = [] } = useProjects();
  const updateProject = useUpdateProject();
  const saveDocument = useSaveDocument();

  const [mode, setMode] = useState<PageMode>({ type: 'dashboard' });
  const [reselectState, setReselectState] = useState<{
    project: Project;
    generationStatus: Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>;
    isGenerating: boolean;
    selectedOutputs: OutputDocumentType[];
  } | null>(null);

  // Server-evaluated unlock state for the reselect flow's project.
  const { data: reselectUnlocks } = useUnlockedOutputs(
    reselectState?.project.wizardData,
  );

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, []);

  // In-cache lookup — the projects list is already fetched by useProjects().
  const findProject = (id: string): Project | undefined => projects.find((p) => p.id === id);

  const handleOpenReselect = (projectId: string) => {
    const proj = findProject(projectId);
    if (!proj) return;
    setReselectState({
      project: proj,
      generationStatus: new Map(),
      isGenerating: false,
      selectedOutputs: proj.selectedOutputs ?? [],
    });
    setMode({ type: 'reselect', projectId });
  };

  const handleGenerate = async () => {
    if (!reselectState) return;
    const { project, selectedOutputs } = reselectState;
    if (selectedOutputs.length === 0) return;

    const initialStatus = new Map<OutputDocumentType, 'pending' | 'generating' | 'complete' | 'error'>();
    selectedOutputs.forEach((id) => initialStatus.set(id, 'pending'));
    setReselectState((prev) => prev ? { ...prev, generationStatus: new Map(initialStatus), isGenerating: true } : prev);

    const generatedDocs: ProjectDocument[] = [];
    try {
      const results = await (generateDocumentsSequentially as (
        projectId: string,
        docTypes: OutputDocumentType[],
        wizardData: Partial<ProjectWizardData>,
        onProgress: (docType: OutputDocumentType, doc: ProjectDocument) => void,
      ) => Promise<ProjectDocument[]>)(
        project.id,
        selectedOutputs,
        project.wizardData,
        (docType, doc) => {
          setReselectState((prev) => {
            if (!prev) return prev;
            const next = new Map(prev.generationStatus);
            next.set(docType, doc.status === 'complete' ? 'complete' : 'error');
            return { ...prev, generationStatus: next };
          });
          generatedDocs.push(doc);
          // Save each doc to Supabase the moment it finishes — a crash
          // mid-batch only loses the in-flight one, not all of them.
          if (doc.status === 'complete') {
            saveDocument.mutate({ projectId: project.id, doc });
          }
        },
      );
      if (results.length > generatedDocs.length) generatedDocs.push(...results.slice(generatedDocs.length));
    } catch {
      setReselectState((prev) => {
        if (!prev) return prev;
        const next = new Map(prev.generationStatus);
        next.forEach((v, k) => { if (v === 'pending' || v === 'generating') next.set(k, 'error'); });
        return { ...prev, generationStatus: next };
      });
    } finally {
      // Persist the project's new counts/status. Documents themselves were
      // saved one-by-one above via saveDocument.mutate.
      updateProject.mutate({
        id: project.id,
        patch: {
          generatedCount: generatedDocs.length,
          selectedOutputs,
          status: 'complete',
        },
      });
      setReselectState((prev) => prev ? { ...prev, isGenerating: false } : prev);
    }
  };

  return (
    <div className="h-[calc(100vh-70px)] flex flex-col px-6 py-6 overflow-hidden">
      <ProjectStudioDashboard
        onNewProject={() => setMode({ type: 'new-wizard' })}
        onOpenProject={(id) => navigate(`/project-studio/${id}`)}
        onEditProject={(id) => {
          const proj = findProject(id);
          if (!proj) return;
          setMode({ type: 'edit-wizard', projectId: id, initialData: { ...proj.wizardData } as ProjectWizardData });
        }}
        onReselectDocuments={handleOpenReselect}
      />

      {/* New project wizard */}
      {mode.type === 'new-wizard' && (
        <WizardModal
          initialStep={1}
          onClose={() => setMode({ type: 'dashboard' })}
          onProjectCreated={(id) => { setMode({ type: 'dashboard' }); navigate(`/project-studio/${id}`); }}
        />
      )}

      {/* Edit project wizard */}
      {mode.type === 'edit-wizard' && (
        <WizardModal
          initialStep={1}
          initialData={mode.initialData}
          editProjectId={mode.projectId}
          onClose={() => setMode({ type: 'dashboard' })}
          onProjectCreated={(id) => { setMode({ type: 'dashboard' }); navigate(`/project-studio/${id}`); }}
        />
      )}

      {/* Reselect documents modal */}
      {mode.type === 'reselect' && reselectState && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.85)', display: 'flex', flexDirection: 'column' }}>
          <OutputSelectionScreen
            projectData={reselectState.project.wizardData as ProjectWizardData}
            unlockedOutputs={(reselectUnlocks ?? []).filter((d) => d.unlocked)}
            lockedOutputs={(reselectUnlocks ?? []).filter((d) => !d.unlocked)}
            selectedOutputs={reselectState.selectedOutputs}
            onToggleOutput={(id) => {
              setReselectState((prev) => {
                if (!prev) return prev;
                const next = prev.selectedOutputs.includes(id)
                  ? prev.selectedOutputs.filter((x) => x !== id)
                  : [...prev.selectedOutputs, id];
                return { ...prev, selectedOutputs: next };
              });
            }}
            onGenerate={handleGenerate}
            onBackToEdit={() => setMode({ type: 'dashboard' })}
            generationStatus={reselectState.generationStatus}
            isGenerating={reselectState.isGenerating}
            onGenerationComplete={() => {
              setMode({ type: 'dashboard' });
              navigate(`/project-studio/${reselectState.project.id}`);
            }}
          />
        </div>
      )}
    </div>
  );
}
