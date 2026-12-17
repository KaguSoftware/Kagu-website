import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

// Liveness + DB check for uptime monitors / Docker HEALTHCHECK / Coolify.
// Always evaluated per request, never cached, no login required
// (src/proxy.ts only matches /admin/*).
export const dynamic = "force-dynamic";

const DB_TIMEOUT_MS = 3000;
const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET() {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DB_TIMEOUT_MS);

  try {
    // Cheapest real read: head request (no rows transferred) on a small,
    // anon-readable table that always exists.
    const { error } = await createPublicClient()
      .from("projects")
      .select("id", { head: true })
      .limit(1)
      .abortSignal(controller.signal);

    if (error) throw error;

    return NextResponse.json(
      {
        status: "ok",
        db: "ok",
        latencyMs: Date.now() - started,
        version: process.env.APP_VERSION || undefined,
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    // Detail stays server-side; the response never leaks URLs/keys.
    console.error("[health] database check failed:", err);
    return NextResponse.json(
      { status: "degraded", db: "error" },
      { status: 503, headers: NO_STORE }
    );
  } finally {
    clearTimeout(timer);
  }
}
