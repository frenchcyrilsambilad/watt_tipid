import { getVercelOidcToken } from "@vercel/oidc";
import type { NextRequest } from "next/server";

export const maxDuration = 120;

const APP_COOKIES = ["access_token", "refresh_token"];
const REQUEST_HEADERS = ["accept", "authorization", "content-type"];
const RESPONSE_HEADERS = [
  "cache-control", "content-disposition", "content-type", "location", "retry-after", "x-request-id",
];

async function forward(request: NextRequest, { params }: RouteContext<"/preview-api/[...path]">) {
  if (process.env.VERCEL_ENV !== "preview" || process.env.PREVIEW_BACKEND_OIDC !== "true") {
    return new Response(null, { status: 404 });
  }

  const backendUrl = process.env.BACKEND_API_URL;
  const token = await getVercelOidcToken().catch(() => null);
  if (!backendUrl?.startsWith("https://") || !token) {
    return Response.json({ detail: "The preview backend connection is unavailable." }, { status: 503 });
  }

  const { path } = await params;
  const target = new URL(backendUrl);
  target.pathname = `${target.pathname.replace(/\/$/, "")}/${path.map(encodeURIComponent).join("/")}`;
  target.search = request.nextUrl.search;

  const headers = new Headers({ "x-vercel-trusted-oidc-idp-token": token });
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookies = APP_COOKIES.flatMap((name) => {
    const cookie = request.cookies.get(name);
    return cookie ? [`${cookie.name}=${cookie.value}`] : [];
  });
  if (cookies.length) headers.set("cookie", cookies.join("; "));

  const requestOptions: RequestInit & { duplex: "half" } = {
    method: request.method,
    headers,
    body: request.body,
    duplex: "half",
    signal: request.signal,
    cache: "no-store",
    redirect: "manual",
  };
  let upstream: Response;
  try {
    upstream = await fetch(target, requestOptions);
  } catch {
    return Response.json({ detail: "Couldn't reach the preview backend." }, { status: 502 });
  }

  const responseHeaders = new Headers();
  for (const name of RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", cookie);
  }
  const location = responseHeaders.get("location");
  if (location) {
    const redirect = new URL(location, target);
    if (redirect.origin === target.origin) {
      responseHeaders.set("location", `/api${redirect.pathname}${redirect.search}`);
    }
  }

  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export {
  forward as GET,
  forward as HEAD,
  forward as OPTIONS,
  forward as POST,
  forward as PUT,
  forward as PATCH,
  forward as DELETE,
};
