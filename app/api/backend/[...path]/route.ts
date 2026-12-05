import type { NextRequest } from "next/server";

/** Keep the FastAPI host server-side and use one browser origin in development and production. */
async function forward(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  // Restrict the bridge to the application's API namespaces, never arbitrary URLs.
  if (
    !["communities", "posts", "comments", "users", "health"].includes(
      path[0],
    ) ||
    path.some((segment) => !/^[A-Za-z0-9_-]+$/.test(segment))
  ) {
    return Response.json({ detail: "Not found" }, { status: 404 });
  }
  const base = (
    process.env.API_BASE_URL || "http://127.0.0.1:8000/api/v1"
  ).replace(/\/$/, "");
  const headers = new Headers({ Accept: "application/json" });
  const token = request.headers.get("Authorization");
  if (token) headers.set("Authorization", token);
  if (request.headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  try {
    const response = await fetch(
      `${base}/${path.join("/")}${request.nextUrl.search}`,
      {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method)
          ? undefined
          : await request.text(),
        signal: AbortSignal.timeout(15000),
        redirect: "error",
        cache: "no-store",
      },
    );
    return new Response(
      response.status === 204 ? null : await response.text(),
      {
        status: response.status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return Response.json(
      {
        detail:
          "KhouryConnect is unavailable right now. Please try again shortly.",
      },
      { status: 503 },
    );
  }
}

export {
  forward as GET,
  forward as POST,
  forward as PATCH,
  forward as PUT,
  forward as DELETE,
};
