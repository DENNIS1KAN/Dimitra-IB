import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { parsePatch, saveProgress } from "@/lib/guide-progress";

// Saves what changed in a study guide (SPEC §15.7 #29). The guide sends only
// the keys that changed and keeps them queued until this answers 200.
export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { subject?: unknown; patch?: unknown } | null;
  const patch = parsePatch(body?.patch);
  if (!patch || typeof body?.subject !== "string") {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (!(await saveProgress(user, body.subject, patch))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
