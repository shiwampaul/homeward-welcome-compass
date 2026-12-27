import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";
import { IS_STATIC_HOST, TRUSTED_ORIGINS, remoteServerFnFetch } from "./lib/hosting";

function isTrustedOrigin(origin: string | null): origin is string {
  return origin !== null && TRUSTED_ORIGINS.includes(origin);
}

// Lets the GitHub Pages copy of the app (a trusted origin, static files only) call the server
// functions here. Those calls carry the person's bearer token and no cookies.
const corsMiddleware = createMiddleware().server(async ({ next, request }) => {
  const origin = request.headers.get("Origin");
  if (!isTrustedOrigin(origin) || !new URL(request.url).pathname.startsWith("/_serverFn/")) {
    return next();
  }
  const cors = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      request.headers.get("Access-Control-Request-Headers") ?? "authorization, content-type",
    "Access-Control-Expose-Headers": "*",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const result = await next();
  const response = result instanceof Response ? result : result.response;
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(cors)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
});

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
  secFetchSite: (site, ctx) =>
    site === "same-origin" ||
    (site === "cross-site" && isTrustedOrigin(ctx.request.headers.get("Origin"))),
  origin: (origin, ctx) => origin === new URL(ctx.request.url).origin || isTrustedOrigin(origin),
});

// requestMiddleware runs on every request; functionMiddleware only on server functions, where
// client sendContext is unvalidated input. Append to these arrays, never replace them.
// Enabling Lovable Cloud adds functionMiddleware: [attachSupabaseAuth], the bearer token that
// requireSupabaseAuth server functions need. Add it by hand only if Lovable Cloud or a
// user-managed Supabase project is connected, no middleware here sets Authorization, and the
// project did not intentionally replace it.
export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  requestMiddleware: [corsMiddleware, errorMiddleware, csrfMiddleware],
  ...(IS_STATIC_HOST ? { serverFns: { fetch: remoteServerFnFetch } } : {}),
}));
