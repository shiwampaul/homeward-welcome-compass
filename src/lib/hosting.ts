// Where the app is hosted. On Lovable everything is served from one origin. The GitHub Pages
// build is static files in a sub-folder, with no server of its own: there, VITE_API_ORIGIN
// names the published Lovable app whose server functions the browser calls instead.

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Origin of the server that runs the server functions, when it is not this page's own. */
export const API_ORIGIN: string | undefined =
  (import.meta.env["VITE_API_ORIGIN"] as string | undefined)?.replace(/\/$/, "") || undefined;

/** True on a static host (GitHub Pages) that has no server of its own. */
export const IS_STATIC_HOST = API_ORIGIN !== undefined;

/** Other sites allowed to call this app's server functions. They send a bearer token, never cookies. */
export const TRUSTED_ORIGINS: ReadonlyArray<string> = ["https://shiwampaul.github.io"];

/** Path of a file in public/, e.g. asset("/images/x.jpg"), correct under a sub-folder too. */
export function asset(path: string): string {
  return `${base}${path}`;
}

/** Full address of a page of this app, for links sent by email. */
export function pageUrl(path: string): string {
  return `${window.location.origin}${base}${path}`;
}

/** Sends server function calls to API_ORIGIN instead of this page's own origin. */
export const remoteServerFnFetch: typeof fetch = (input, init) => {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(raw, window.location.origin);
  const path = base && url.pathname.startsWith(`${base}/`) ? url.pathname.slice(base.length) : url.pathname;
  const target = `${API_ORIGIN}${path}${url.search}`;
  return typeof input === "string" || input instanceof URL
    ? fetch(target, init)
    : fetch(new Request(target, input), init);
};
