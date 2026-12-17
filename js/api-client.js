/**
 * Thin fetch wrapper for the PHP+MongoDB backend under /backend/api/.
 * Handles the CSRF token dance and same-origin session cookie so every
 * other script can just call AMH_API.apiFetch('/auth/patient-login.php', {...}).
 *
 * Requires the site to be served by a PHP server that also serves /backend
 * (see backend/README-BACKEND.md). If the API is unreachable (e.g. this
 * page is opened as a plain static file, or the PHP server isn't running),
 * apiFetch() rejects — callers should catch that and fall back to whatever
 * they did before this backend existed, so the public site never hard-breaks.
 */

// Opening a page by double-clicking it (or a saved file:// bookmark) always
// fails — browsers block fetch() entirely under the file:// origin, and PHP
// obviously can't execute without a server running it. Self-correct instead
// of throwing opaque CORS errors: bounce to the same path/query on the local
// dev server. (A handful of pages used to do this individually and pointed
// at port 5000, which nothing runs on — centralized here, on the actual
// port, so every page that loads this file is covered automatically.)
const AMH_DEV_SERVER_ORIGIN = 'http://localhost:8000';
if (window.location.protocol === 'file:') {
    window.location.replace(AMH_DEV_SERVER_ORIGIN + window.location.pathname.replace(/^.*[\\/]/, '/') + window.location.search);
}

const AMH_API = (() => {
    const getApiBase = () => {
        let path = window.location.pathname;
        if (/\.[a-zA-Z0-9]+$/.test(path)) {
            path = path.substring(0, path.lastIndexOf('/'));
        }
        if (path.endsWith('/')) {
            path = path.slice(0, -1);
        }
        if (path.endsWith('/backend/api')) {
            return path;
        }
        if (path.endsWith('/backend')) {
            return path + '/api';
        }
        return (path || '') + '/backend/api';
    };

    let API_BASE = getApiBase();
    let csrfToken = null;
    let csrfPromise = null;

    async function refreshCsrf() {
        if (!csrfPromise) {
            csrfPromise = fetch(`${API_BASE}/auth/csrf.php`, { credentials: 'include' })
                .then(async r => {
                    const isLocalDev = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
                    if (!r.ok && isLocalDev && API_BASE !== 'http://localhost:8000/backend/api') {
                        // Fallback to local dev server if XAMPP subfolder 404s
                        const altRes = await fetch(`http://localhost:8000/backend/api/auth/csrf.php`, { credentials: 'include' }).catch(() => null);
                        if (altRes && altRes.ok) {
                            API_BASE = 'http://localhost:8000/backend/api';
                            return altRes.json();
                        }
                    }
                    return r.json();
                })
                .then(json => {
                    csrfToken = json?.data?.csrf_token || null;
                    csrfPromise = null;
                    return csrfToken;
                })
                .catch(err => {
                    csrfPromise = null;
                    throw err;
                });
        }
        return csrfPromise;
    }

    /**
     * @param {string} path      e.g. '/auth/patient-login.php'
     * @param {object} opts      { method, body, isForm }
     *   - body: plain object (sent as JSON) or a FormData instance (set isForm: true)
     */
    async function apiFetch(path, opts = {}) {
        const method = opts.method || 'GET';
        const isForm = !!opts.isForm;
        const headers = {};
        if (!isForm && opts.body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        if (method !== 'GET' && !csrfToken) {
            await refreshCsrf();
        }
        if (method !== 'GET' && csrfToken) {
            headers['X-CSRF-Token'] = csrfToken;
        }

        const res = await fetch(`${API_BASE}${path}`, {
            method,
            headers,
            credentials: 'include',
            body: opts.body === undefined ? undefined : (isForm ? opts.body : JSON.stringify(opts.body)),
        });

        let json;
        try {
            json = await res.json();
        } catch {
            throw new Error(`Unexpected response from ${path} (HTTP ${res.status})`);
        }

        // CSRF token can go stale (session just started, or expired) — refresh once and retry.
        if (res.status === 403 && /csrf/i.test(json.message || '') && !opts._retried) {
            csrfToken = null;
            await refreshCsrf();
            return apiFetch(path, { ...opts, _retried: true });
        }

        json.__httpStatus = res.status;
        return json;
    }

    return { apiFetch, refreshCsrf, get API_BASE() { return API_BASE; } };
})();
