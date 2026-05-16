// ============================================================
// useProjects — Supabase-backed Project Studio storage.
// Replaces the old localStorage 'rover-iq-projects' /
// 'rover-iq-project-documents' keys. JWT-required endpoints
// in backend/project_studio/router.py.
// ============================================================

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '../../config/env';
import { authHeaders } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type {
  Project,
  ProjectDocument,
  ProjectStatus,
  ProjectWizardData,
  OutputDocumentType,
} from '../../types/project-studio';

// ── Wire format (snake_case, matches backend Pydantic) ────────────────────

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  reference_tag: string | null;
  client_name: string | null;
  status: ProjectStatus;
  wizard_data: Partial<ProjectWizardData>;
  selected_outputs: OutputDocumentType[];
  generated_count: number;
  total_unlocked: number;
  wizard_data_changes: Record<string, string>;
  created_at: string;
  updated_at: string;
  // When fetched via /api/projects/{id}, the embedded docs come back here:
  project_documents?: ProjectDocumentRow[];
}

interface ProjectDocumentRow {
  id: string;
  project_id: string;
  user_id: string;
  document_type: OutputDocumentType;
  title: string;
  content: string;
  status: 'generating' | 'complete' | 'error';
  version: number;
  generated_at: string;
  project_snapshot_at: string | null;
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens: number;
  cache_read_input_tokens: number;
  total_tokens: number;
  model: string | null;
}

// ── Mappers ───────────────────────────────────────────────────────────────

function rowToProject(row: ProjectRow): Project {
  const wd = row.wizard_data ?? {};
  return {
    id              : row.id,
    userId          : row.user_id,
    name            : row.name,
    referenceTag    : row.reference_tag ?? undefined,
    clientName      : row.client_name ?? '',
    // The next four are derived from wizardData rather than stored as
    // top-level columns. Lets dashboard cards render without hydrating
    // wizardData.
    companyName     : wd.companyName ?? '',
    location        : [wd.projectCity, wd.projectCountry].filter(Boolean).join(', '),
    description     : wd.projectDescription ?? '',
    status          : row.status,
    wizardData      : wd,
    unlockedOutputs : [], // recomputed on the fly by evaluateUnlockedOutputs
    selectedOutputs : row.selected_outputs ?? [],
    generatedCount  : row.generated_count ?? 0,
    totalUnlocked   : row.total_unlocked ?? 0,
    createdAt       : row.created_at,
    updatedAt       : row.updated_at,
    wizardDataChanges: row.wizard_data_changes ?? {},
  };
}

function rowToDocument(row: ProjectDocumentRow): ProjectDocument {
  return {
    id                       : row.id,
    projectId                : row.project_id,
    documentType             : row.document_type,
    title                    : row.title,
    content                  : row.content,
    status                   : row.status,
    version                  : row.version,
    generatedAt              : row.generated_at,
    createdAt                : row.generated_at,
    projectSnapshotAt        : row.project_snapshot_at ?? undefined,
    inputTokens              : row.input_tokens,
    outputTokens             : row.output_tokens,
    cacheCreationInputTokens : row.cache_creation_input_tokens,
    cacheReadInputTokens     : row.cache_read_input_tokens,
    totalTokens              : row.total_tokens,
    model                    : row.model ?? undefined,
  };
}

/** Patches the frontend Project shape → backend wire shape. Only sends fields
 *  the caller actually set, so PATCH semantics (partial update) work. */
function projectToPatchPayload(patch: Partial<Project>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (patch.name              !== undefined) out.name                = patch.name;
  if (patch.referenceTag      !== undefined) out.reference_tag       = patch.referenceTag;
  if (patch.clientName        !== undefined) out.client_name         = patch.clientName;
  if (patch.status            !== undefined) out.status              = patch.status;
  if (patch.wizardData        !== undefined) out.wizard_data         = patch.wizardData;
  if (patch.selectedOutputs   !== undefined) out.selected_outputs    = patch.selectedOutputs;
  if (patch.generatedCount    !== undefined) out.generated_count     = patch.generatedCount;
  if (patch.totalUnlocked     !== undefined) out.total_unlocked      = patch.totalUnlocked;
  if (patch.wizardDataChanges !== undefined) out.wizard_data_changes = patch.wizardDataChanges;
  return out;
}

function documentToPayload(doc: Partial<ProjectDocument>): Record<string, unknown> {
  // Token columns intentionally omitted — tokens are now aggregated per
  // (user, day) in the unified `usage` table (migration 0011). The
  // project_documents columns remain in the schema for backward compat
  // with old rows but are no longer populated for new documents.
  return {
    document_type       : doc.documentType,
    title               : doc.title,
    content             : doc.content,
    status              : doc.status ?? 'complete',
    version             : doc.version ?? 1,
    project_snapshot_at : doc.projectSnapshotAt ?? null,
    model               : doc.model ?? null,
  };
}

// ── HTTP helpers ──────────────────────────────────────────────────────────

const API = `${env.apiUrl}/api`;

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: await authHeaders() });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json();
}

async function apiJson<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail ?? `API ${res.status}: ${path}`);
  }
  return res.json();
}

async function apiDelete(path: string): Promise<void> {
  const res = await fetch(`${API}${path}`, {
    method: 'DELETE',
    headers: await authHeaders(),
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
}

// ── Queries ───────────────────────────────────────────────────────────────

/** Dashboard: all of the caller's projects, newest first. */
export function useProjects() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['projects', user?.id],
    queryFn: async () => {
      const rows = await apiGet<ProjectRow[]>('/projects');
      return rows.map(rowToProject);
    },
    enabled: Boolean(user),
    staleTime: 30_000,
  });
}

/** Detail page: one project plus its documents (single round-trip). */
export function useProject(projectId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['project', user?.id, projectId],
    queryFn: async () => {
      const row = await apiGet<ProjectRow>(`/projects/${projectId}`);
      const docs = (row.project_documents ?? []).map(rowToDocument);
      return { project: rowToProject(row), documents: docs };
    },
    enabled: Boolean(user) && Boolean(projectId),
    staleTime: 30_000,
  });
}

// ── Mutations ─────────────────────────────────────────────────────────────

/** Creates a new project. Returns the created Project so callers can grab
 *  its server-generated id (the wizard does this on first save). */
export function useCreateProject() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (patch: Partial<Project>) => {
      const row = await apiJson<ProjectRow>('POST', '/projects', projectToPatchPayload(patch));
      return rowToProject(row);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects', user?.id] });
    },
  });
}

/** Partial update — used both by the wizard auto-save (high frequency) and
 *  by manual edits / regenerate flows. */
export function useUpdateProject() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Project> }) => {
      const row = await apiJson<ProjectRow>(
        'PATCH', `/projects/${id}`, projectToPatchPayload(patch),
      );
      return rowToProject(row);
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['projects', user?.id] });
      queryClient.setQueryData(['project', user?.id, updated.id], (prev: unknown) => {
        if (prev && typeof prev === 'object' && 'documents' in prev) {
          return { ...(prev as { documents: ProjectDocument[] }), project: updated };
        }
        return { project: updated, documents: [] };
      });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiDelete(`/projects/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['projects', user?.id] });
      queryClient.removeQueries({ queryKey: ['project', user?.id, id] });
    },
  });
}

/** Saves one generated document. Called incrementally as each doc finishes
 *  during a multi-doc generation batch, so a crash mid-batch keeps the
 *  already-generated docs. */
export function useSaveDocument() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (
      { projectId, doc }: { projectId: string; doc: Partial<ProjectDocument> },
    ) => {
      const row = await apiJson<ProjectDocumentRow>(
        'POST', `/projects/${projectId}/documents`, documentToPayload(doc),
      );
      return rowToDocument(row);
    },
    onSuccess: (saved) => {
      // Refresh the detail page so the new doc appears in its sidebar.
      queryClient.invalidateQueries({
        queryKey: ['project', user?.id, saved.projectId],
      });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (
      { projectId, docId }: { projectId: string; docId: string },
    ) => {
      await apiDelete(`/projects/${projectId}/documents/${docId}`);
      return { projectId, docId };
    },
    onSuccess: ({ projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['project', user?.id, projectId] });
    },
  });
}
