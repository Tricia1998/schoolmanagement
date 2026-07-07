/**
 * apiFetch.ts
 *
 * Installs a global fetch interceptor so every /api/ request automatically
 * carries the X-School-ID header matching the currently active school.
 *
 * The active school ID is stored in localStorage under 'sms_active_school_id'.
 * It is set:
 *   - On app load: read from /api/school-identity (silent — no reload)
 *   - After load-all confirms schoolId (silent — no reload)
 *   - When a user explicitly switches to a DIFFERENT school account (triggers reload)
 */

const STORAGE_KEY = 'sms_active_school_id';

// ── Get the active school ID ───────────────────────────────────────────────
export function getActiveSchoolId(): string {
  return localStorage.getItem(STORAGE_KEY) || '';
}

/**
 * Silently store the school ID without triggering a page reload.
 * Use this on startup and when confirming the current school identity.
 */
export function initActiveSchoolId(id: string): void {
  if (id) localStorage.setItem(STORAGE_KEY, id);
}

/**
 * Switch to a different school. Only reloads if the school ID actually changed.
 * Use this in handleLoginSuccess and handleSwitchAccount.
 */
export function setActiveSchoolId(id: string): void {
  if (!id) return;
  const current = getActiveSchoolId();
  localStorage.setItem(STORAGE_KEY, id);
  // Only fire the change event — and therefore reload — if the school actually changed
  if (id !== current && current !== '') {
    window.dispatchEvent(new CustomEvent('schoolIdChanged', { detail: id }));
  }
}

// ── Install the global fetch interceptor ─────────────────────────────────
const _originalFetch = window.fetch.bind(window);

window.fetch = function patchedFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : (input as Request).url;

  // Only inject header on same-origin /api/ calls
  if (url.startsWith('/api/') || url.startsWith(window.location.origin + '/api/')) {
    const schoolId = getActiveSchoolId();
    if (schoolId) {
      const headers = new Headers(init?.headers);
      if (!headers.has('x-school-id')) {
        headers.set('x-school-id', schoolId);
      }
      return _originalFetch(input, { ...init, headers });
    }
  }

  return _originalFetch(input, init);
};

// ── Bootstrap: fetch the server's own school identity on startup ──────────
// Called once in main.tsx before the app renders. Uses the silent setter
// so startup never triggers a reload.
export async function bootstrapSchoolId(): Promise<string> {
  const stored = getActiveSchoolId();
  if (stored) return stored; // already set from a previous session

  try {
    const res = await _originalFetch('/api/school-identity');
    if (res.ok) {
      const data = await res.json();
      if (data.schoolId) {
        initActiveSchoolId(data.schoolId); // silent — no reload
        return data.schoolId;
      }
    }
  } catch {
    // Server unreachable — header omitted, server falls back to ENV_SCHOOL_ID
  }

  return '';
}
