// ============================================================
// useUnlockedOutputs — server-authoritative unlock state.
// The backend is the only place that decides which of the 20
// output documents are eligible for generation; this hook is
// a read-only view used by the wizard and the dashboard.
// ============================================================

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { env } from '../../config/env';
import { authHeaders } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type {
  OutputDocument,
  ProjectWizardData,
} from '../../types/project-studio';

const DEBOUNCE_MS = 400;

function useDebounced<T>(value: T, delay = DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

async function postEvaluateUnlocks(
  wizardData: Partial<ProjectWizardData>,
): Promise<OutputDocument[]> {
  const res = await fetch(`${env.apiUrl}/api/evaluate-unlocks`, {
    method: 'POST',
    headers: {
      ...(await authHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ wizard_data: wizardData }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail ?? `evaluate-unlocks ${res.status}`);
  }
  return res.json() as Promise<OutputDocument[]>;
}

/** Server-evaluated unlock state for the supplied wizard data. The wizard
 *  data is debounced so rapid typing does not spam the backend; React Query
 *  keeps the previous result visible until the new evaluation arrives. */
export function useUnlockedOutputs(
  wizardData: Partial<ProjectWizardData> | null | undefined,
) {
  const { user } = useAuth();
  const debounced = useDebounced(wizardData ?? {}, DEBOUNCE_MS);
  return useQuery<OutputDocument[]>({
    queryKey: ['unlocked-outputs', user?.id, debounced],
    queryFn: () => postEvaluateUnlocks(debounced),
    enabled: Boolean(user),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

/** One-shot evaluation. Useful when a button-press flow (wizard submit,
 *  regenerate) needs the current unlock list without subscribing to it. */
export async function fetchUnlockedOutputs(
  wizardData: Partial<ProjectWizardData>,
): Promise<OutputDocument[]> {
  return postEvaluateUnlocks(wizardData);
}
