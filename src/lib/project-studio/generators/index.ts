// ============================================================
// PROJECT STUDIO — Document Generators
// Calls the FastAPI backend (/api/document/generate*), which
// forwards to Claude (Anthropic). All prompt construction and
// LLM credentials live server-side.
// ============================================================

import type { OutputDocumentType, ProjectDocument, ProjectWizardData } from '../../../types/project-studio';
// Prompt templates now live on the backend — frontend just sends doc type +
// wizard data. See backend/project_studio/prompts.py.
import { pushError } from '../../notifications';
import { env } from '../../../config/env';
import { authHeaders } from '../../api';

// ---------------------------------------------------------------------------
// Re-export legacy types so existing consumers are not broken
// ---------------------------------------------------------------------------
export type GenerationStatus = 'idle' | 'generating' | 'complete' | 'error';
export type GenerationStatusMap = Map<OutputDocumentType, GenerationStatus>;

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const DOC_TITLES: Record<OutputDocumentType, string> = {
  BOQ: 'Bill of Quantities',
  CONTROL_PHILOSOPHY: 'Control Philosophy & Sequence of Operations',
  SYSTEM_ARCHITECTURE: 'System Architecture Description',
  SLD: 'Single Line Diagram Description',
  FLOWCHARTS: 'Process Flowcharts',
  IO_LIST: 'I/O List',
  WIRING_SCHEMATICS: 'Wiring Schematics Description',
  SDS: 'Software Design Specification',
  PID_CHECKLIST: 'P&ID Review Checklist',
  INSTRUMENT_INDEX: 'Instrument Index',
  CABLE_SCHEDULE: 'Cable Schedule',
  NETWORK_ARCHITECTURE: 'Network Architecture Document',
  ALARM_EVENT_LIST: 'Alarm & Event List',
  RISK_ASSESSMENT: 'Risk Assessment',
  FAT_DOCUMENT: 'Factory Acceptance Test Procedure',
  SAT_CHECKLIST: 'Site Acceptance Test Checklist',
  OM_MANUAL: 'Operations & Maintenance Manual',
  FSRS: 'Functional Safety Requirements Specification',
  CYBERSECURITY_ASSESSMENT: 'Cybersecurity Assessment (IEC 62443)',
  TRAINING_MATERIALS: 'Training Materials',
};

// ---------------------------------------------------------------------------
// Core generation function
// ---------------------------------------------------------------------------

/**
 * Generates the Markdown content for a single document type.
 *
 * In development mode, returns a realistic placeholder after a simulated delay.
 * Swap the placeholder block for the real API call once the Anthropic SDK is
 * installed and VITE_ANTHROPIC_API_KEY is configured.
 *
 * @param documentType - The type of document to generate
 * @param projectData  - The full project wizard data
 * @returns The generated document as a Markdown string
 */
export async function generateDocument(
  documentType: OutputDocumentType,
  projectData: ProjectWizardData
): Promise<string>;

/**
 * Overload: legacy signature used by existing UI code.
 * Wraps the string result in a ProjectDocument object.
 */
export async function generateDocument(
  projectId: string,
  documentType: OutputDocumentType,
  projectData: Partial<ProjectWizardData>
): Promise<ProjectDocument>;

export async function generateDocument(
  firstArg: OutputDocumentType | string,
  secondArg: OutputDocumentType | ProjectWizardData,
  thirdArg?: Partial<ProjectWizardData>
): Promise<string | ProjectDocument> {
  // Detect which overload was called
  const isLegacy = thirdArg !== undefined;

  const documentType: OutputDocumentType = isLegacy
    ? (secondArg as OutputDocumentType)
    : (firstArg as OutputDocumentType);

  const projectData: ProjectWizardData = isLegacy
    ? (thirdArg as ProjectWizardData)
    : (secondArg as ProjectWizardData);

  const projectId: string = isLegacy ? (firstArg as string) : '';

  // Prompts now live on the backend — we send the doc type + wizard data
  // and the backend assembles the system + user prompts for Claude.
  const response = await fetch(`${env.apiUrl}/api/document/generate`, {
    method: 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      document_type: documentType,
      wizard_data: projectData,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error ?? `HTTP ${response.status}`);
  }

  const result = await response.json() as { content: string };
  const content = result.content;

  if (isLegacy) {
    const now = new Date().toISOString();
    const doc: ProjectDocument = {
      id                : generateId(),
      projectId,
      documentType,
      title             : DOC_TITLES[documentType],
      content,
      status            : 'complete',
      version           : 1,
      generatedAt       : now,
      createdAt         : now,
      projectSnapshotAt : now,
    };
    return doc;
  }

  return content;
}

// ---------------------------------------------------------------------------
// Sequential batch generation — primary signature
// ---------------------------------------------------------------------------

/**
 * Generates multiple documents one at a time, reporting progress via callback.
 *
 * Sequential (not parallel) generation avoids rate-limiting issues and provides
 * smooth per-document progress updates to the UI.
 *
 * @param types       - Ordered list of document types to generate
 * @param projectData - The full project wizard data
 * @param onProgress  - Callback fired before generation starts ('generating'),
 *                      after success ('complete'), or on failure ('error')
 * @returns A Map of document type → generated Markdown content.
 *          Failed documents are stored as an empty string.
 */
export async function generateDocumentsSequentially(
  types: OutputDocumentType[],
  projectData: ProjectWizardData,
  onProgress: (
    type: OutputDocumentType,
    status: 'generating' | 'complete' | 'error'
  ) => void
): Promise<Map<OutputDocumentType, string>>;

/**
 * Overload: legacy signature used by existing UI code.
 */
export async function generateDocumentsSequentially(
  projectId: string,
  docTypes: OutputDocumentType[],
  wizardData: Partial<ProjectWizardData>,
  onProgress: (docType: OutputDocumentType, doc: ProjectDocument) => void
): Promise<ProjectDocument[]>;

export async function generateDocumentsSequentially(
  firstArg: OutputDocumentType[] | string,
  secondArg: ProjectWizardData | OutputDocumentType[],
  thirdArg:
    | ((type: OutputDocumentType, status: 'generating' | 'complete' | 'error') => void)
    | Partial<ProjectWizardData>,
  fourthArg?: (docType: OutputDocumentType, doc: ProjectDocument) => void
): Promise<Map<OutputDocumentType, string> | ProjectDocument[]> {
  const isLegacy = fourthArg !== undefined;

  if (isLegacy) {
    // Legacy signature: (projectId, docTypes, wizardData, onProgress)
    const projectId = firstArg as string;
    const docTypes = secondArg as OutputDocumentType[];
    const wizardData = thirdArg as Partial<ProjectWizardData>;
    const onProgress = fourthArg as (docType: OutputDocumentType, doc: ProjectDocument) => void;

    const results: ProjectDocument[] = [];
    for (const docType of docTypes) {
      const doc = await (generateDocument as (
        projectId: string,
        documentType: OutputDocumentType,
        projectData: Partial<ProjectWizardData>
      ) => Promise<ProjectDocument>)(projectId, docType, wizardData);
      results.push(doc);
      onProgress(docType, doc);
    }
    return results;
  }

  // Primary signature: (types, projectData, onProgress)
  const types = firstArg as OutputDocumentType[];
  const projectData = secondArg as ProjectWizardData;
  const onProgress = thirdArg as (
    type: OutputDocumentType,
    status: 'generating' | 'complete' | 'error'
  ) => void;

  const results = new Map<OutputDocumentType, string>();

  for (const type of types) {
    onProgress(type, 'generating');
    try {
      const content = await (generateDocument as (
        documentType: OutputDocumentType,
        projectData: ProjectWizardData
      ) => Promise<string>)(type, projectData);
      results.set(type, content);
      onProgress(type, 'complete');
    } catch (error) {
      console.error(`[Project Studio] Failed to generate document: ${type}`, error);
      results.set(type, '');
      onProgress(type, 'error');
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Internal streaming helper — uses SSE endpoint for real-time token progress
// ---------------------------------------------------------------------------

interface ProviderUsage {
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens?: number;
  cacheReadInputTokens?: number;
  totalTokens: number;
}

interface GenerationResult {
  content: string;
  totalTokens: number;
  /** Real token usage from the LLM provider (Anthropic). Absent for legacy/Ollama responses. */
  usage?: ProviderUsage;
  /** Model that produced the document, e.g. claude-opus-4-7. */
  model?: string;
}

/** Non-streaming fallback used when the SSE endpoint returns empty content. */
async function generateDocFallback(
  documentType: OutputDocumentType,
  projectData: ProjectWizardData,
): Promise<GenerationResult> {
  // 2-minute hard timeout so a hung request never blocks the whole batch
  const ctrl = new AbortController();
  const timeoutId = setTimeout(() => ctrl.abort(), 120_000);

  try {
    // Non-streaming fallback — same type-aware endpoint, just without SSE.
    const response = await fetch(`${env.apiUrl}/api/document/generate`, {
      method : 'POST',
      headers: {
        ...(await authHeaders()),
        'Content-Type': 'application/json',
      },
      body   : JSON.stringify({ document_type: documentType, wizard_data: projectData }),
      signal : ctrl.signal,
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error((err as { error?: string }).error ?? `HTTP ${response.status}`);
    }
    const data = await response.json() as {
      content?: string;
      model?: string;
      usage?: ProviderUsage;
    };
    const content = (data.content ?? '').trim();
    if (!content) throw new Error('Model returned empty content');
    const totalTokens = data.usage?.totalTokens ?? Math.ceil(content.length / 4);
    return { content, totalTokens, usage: data.usage, model: data.model };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Generation timed out after 120 s — the model server may be overloaded or the prompt too large.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function streamDoc(
  documentType: OutputDocumentType,
  projectData: ProjectWizardData,
  estimatedTokens: number,
  onTokenProgress?: (pct: number) => void
): Promise<GenerationResult> {
  const response = await fetch(`${env.apiUrl}/api/document/generate-stream`, {
    method : 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/json',
    },
    body   : JSON.stringify({ document_type: documentType, wizard_data: projectData }),
  });

  if (!response.ok || !response.body) {
    // Streaming endpoint failed — fall back to non-streaming
    console.warn('[Project Studio] /api/document/generate-stream not OK, falling back to /api/document/generate');
    return generateDocFallback(documentType, projectData);
  }

  return new Promise<GenerationResult>((resolve, reject) => {
    const reader  = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer      = '';
    let fullContent = '';
    let chunkCount  = 0;

    const read = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            // If the stream ended without any content, fall back to non-streaming
            if (!fullContent.trim()) {
              try {
                const fallback = await generateDocFallback(documentType, projectData);
                resolve(fallback);
              } catch (err) {
                reject(err instanceof Error ? err : new Error(String(err)));
              }
              return;
            }
            resolve({ content: fullContent, totalTokens: chunkCount });
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            const raw = trimmed.slice(6).trim();
            try {
              const parsed = JSON.parse(raw) as {
                delta?  : string;
                tokens? : number;
                done?   : boolean;
                content?: string;
                error?  : string;
                model?  : string;
                usage?  : ProviderUsage;
              };
              if (parsed.error) { reject(new Error(parsed.error)); return; }
              if (parsed.done) {
                const finalContent = (parsed.content ?? fullContent).trim();
                if (!finalContent) {
                  // Empty content from stream — try non-streaming fallback
                  try {
                    const fallback = await generateDocFallback(documentType, projectData);
                    resolve(fallback);
                  } catch (err) {
                    reject(err instanceof Error ? err : new Error(String(err)));
                  }
                  return;
                }
                const totalTokens = parsed.usage?.totalTokens ?? parsed.tokens ?? chunkCount;
                resolve({
                  content : finalContent,
                  totalTokens,
                  usage   : parsed.usage,
                  model   : parsed.model,
                });
                return;
              }
              if (parsed.delta) {
                fullContent += parsed.delta;
                chunkCount   = parsed.tokens ?? chunkCount + 1;
                if (onTokenProgress && estimatedTokens > 0) {
                  // Fills to 95% as chunks arrive; snaps to 100% on completion.
                  onTokenProgress(Math.min((chunkCount / estimatedTokens) * 95, 95));
                }
              }
            } catch { /* skip malformed SSE lines */ }
          }
        }
      } catch (err) { reject(err); }
    };

    read();
  });
}

// ---------------------------------------------------------------------------
// generateDocumentsWithProgress — primary generation path for the wizard UI
// Uses real-time token streaming so each document's progress bar fills live.
// ---------------------------------------------------------------------------

export async function generateDocumentsWithProgress(
  projectId   : string,
  docTypes    : OutputDocumentType[],
  projectData : ProjectWizardData,
  onStatusChange : (docType: OutputDocumentType, status: 'generating' | 'complete' | 'error') => void,
  onDocProgress  : (docType: OutputDocumentType, pct: number) => void
): Promise<ProjectDocument[]> {
  const results: ProjectDocument[] = [];
  // Exponential moving average of token count per doc (seed = 800, typical for engineering docs)
  let avgTokens      = 800;
  let completedCount = 0;

  for (const docType of docTypes) {
    onStatusChange(docType, 'generating');
    onDocProgress(docType, 0);

    // Prompts are now built on the backend from docType + projectData.
    const now = new Date().toISOString();

    try {
      const { content, totalTokens, usage, model } = await streamDoc(
        docType,
        projectData,
        avgTokens,
        (pct) => onDocProgress(docType, pct)
      );

      // Update rolling average
      if (totalTokens > 0) {
        completedCount++;
        avgTokens = completedCount === 1
          ? totalTokens
          : Math.round(avgTokens * 0.6 + totalTokens * 0.4);
      }

      onDocProgress(docType, 100);
      onStatusChange(docType, 'complete');

      results.push({
        id                       : generateId(),
        projectId,
        documentType             : docType,
        title                    : DOC_TITLES[docType],
        content,
        status                   : 'complete',
        version                  : 1,
        generatedAt              : now,
        createdAt                : now,
        projectSnapshotAt        : now,
        inputTokens              : usage?.inputTokens,
        outputTokens             : usage?.outputTokens,
        cacheCreationInputTokens : usage?.cacheCreationInputTokens,
        cacheReadInputTokens     : usage?.cacheReadInputTokens,
        totalTokens              : usage?.totalTokens ?? totalTokens,
        model,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error(`[Project Studio] Failed to stream: ${docType}`, err);
      onDocProgress(docType, 0);
      onStatusChange(docType, 'error');

      const lower = errMsg.toLowerCase();
      const isRateLimited = lower.includes('rate-limit') || lower.includes('429');

      let fix = 'Check the API status pill (top-center) and verify the backend is reachable, then retry.';
      if (isRateLimited) {
        fix = 'Anthropic is rate-limiting this request. Wait 30-60 seconds and retry, or reduce the number of documents generated at once.';
      } else if (lower.includes('empty')) {
        fix = 'The model returned an empty response — usually due to context length or a transient issue. Try again, or shorten the project description / reference document content.';
      } else if (lower.includes('timed out')) {
        fix = 'Generation took longer than 120 seconds. The prompt may be too large — reduce reference document content or split the generation into smaller batches.';
      } else if (lower.includes('http')) {
        fix = 'The AI service returned an error. Check the API status pill (top-center) and the backend logs, then retry.';
      }

      pushError({
        title : `${DOC_TITLES[docType]} — generation failed`,
        detail: errMsg,
        fix,
      });

      results.push({
        id                : generateId(),
        projectId,
        documentType      : docType,
        title             : DOC_TITLES[docType],
        content           : '',
        status            : 'error' as const,
        version           : 1,
        generatedAt       : now,
        createdAt         : now,
        projectSnapshotAt : now,
      });
    }
  }

  return results;
}

