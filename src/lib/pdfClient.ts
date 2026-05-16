// ============================================================
// PDF Client — thin browser-side wrapper around the backend's
// /api/generate-pdf endpoint. The backend (Playwright + the
// authoritative pdf_template.py) is the only place PDFs are
// rendered; this module just packages the request and handles
// the file download.
// ============================================================

import type { CompanyProfile } from '../types/company-profile';
import type { Project, ProjectDocument } from '../types/project-studio';
import { buildContentHtml } from './buildDocumentHtml';
import { env } from '../config/env';
import { authHeaders } from './api';

// ── File name builder ─────────────────────────────────────────────────────────

function safeName(s: string) {
  return String(s).replace(/[<>:"/\\|?*\r\n]/g, '-').replace(/\s+/g, ' ').trim();
}

export function buildPdfFileName(doc: ProjectDocument, project: Project): string {
  const tag   = safeName(project.referenceTag?.trim() || project.name.trim());
  const title = safeName(doc.title);
  const ver   = `v${doc.version ?? 1}`;
  const date  = (doc.generatedAt ?? doc.createdAt ?? new Date().toISOString()).slice(0, 10);
  return `${tag} - ${title} ${ver} ${date}.pdf`;
}

// ── Core generator — POSTs to backend, returns a Blob ─────────────────────────

export async function buildPdfBlobForDoc(
  doc    : ProjectDocument,
  project: Project,
  cp     : CompanyProfile,
): Promise<Blob> {
  const contentHtml = buildContentHtml(doc, cp);

  const res = await fetch(`${env.apiUrl}/api/generate-pdf`, {
    method: 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contentHtml,
      documentTitle: doc.title,
      version      : doc.version ?? 1,
      generatedAt  : doc.generatedAt ?? doc.createdAt ?? new Date().toISOString(),
      project: {
        name        : project.name,
        referenceTag: project.referenceTag ?? '',
        clientName  : project.clientName ?? '',
        location    : project.location ?? '',
      },
      companyProfile: cp,
    }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail ?? `generate-pdf ${res.status}`);
  }

  return res.blob();
}

// ── Single download ───────────────────────────────────────────────────────────

export async function exportDocumentAsPdf(
  doc    : ProjectDocument,
  project: Project,
  cp     : CompanyProfile,
): Promise<void> {
  const blob     = await buildPdfBlobForDoc(doc, project, cp);
  const fileName = buildPdfFileName(doc, project);
  triggerBlobDownload(blob, fileName);
}

// ── Bulk download ─────────────────────────────────────────────────────────────

export interface BulkDownloadOptions {
  docs        : ProjectDocument[];
  project     : Project;
  cp          : CompanyProfile;
  folderHandle?: FileSystemDirectoryHandle | null;
  onProgress  : (done: number, total: number, currentTitle: string) => void;
}

export async function downloadDocsToFolder(opts: BulkDownloadOptions): Promise<void> {
  const { docs, project, cp, folderHandle, onProgress } = opts;

  for (let i = 0; i < docs.length; i++) {
    const doc = docs[i];
    onProgress(i, docs.length, doc.title);

    const blob     = await buildPdfBlobForDoc(doc, project, cp);
    const fileName = buildPdfFileName(doc, project);

    if (folderHandle) {
      try {
        const fileHandle = await folderHandle.getFileHandle(fileName, { create: true });
        const writable   = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
      } catch {
        triggerBlobDownload(blob, fileName);
      }
    } else {
      triggerBlobDownload(blob, fileName);
    }
  }
  onProgress(docs.length, docs.length, '');
}

// ── Folder picker (Chrome / Edge only) ───────────────────────────────────────

export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const handle = await (window as Window & {
      showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker?.();
    return handle ?? null;
  } catch (e: unknown) {
    if ((e as { name?: string }).name === 'AbortError') return null;
    return null;
  }
}

// ── PDF settings (BulkPdfDownloadDialog preferences) ──────────────────────────

const SETTINGS_KEY = 'rover-iq-pdf-settings';

export interface PdfDownloadSettings {
  rememberFolder: boolean;
  alwaysAsk     : boolean;
}

const DEFAULT_SETTINGS: PdfDownloadSettings = { rememberFolder: false, alwaysAsk: true };

export function loadPdfSettings(): PdfDownloadSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

export function savePdfSettings(s: PdfDownloadSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

let _sessionFolderHandle: FileSystemDirectoryHandle | null = null;
export function getSessionFolderHandle()                              { return _sessionFolderHandle; }
export function setSessionFolderHandle(h: FileSystemDirectoryHandle | null) { _sessionFolderHandle = h; }

// ── Blob download trigger ─────────────────────────────────────────────────────

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a   = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 150);
}
