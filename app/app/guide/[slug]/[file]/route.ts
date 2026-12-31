import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { canOpenGuide, readGuideFile } from "@/lib/guides";

// The study guide's page and its files (SPEC §15.7 #28). A route handler is
// not wrapped by app/app/layout.tsx, so access is checked here, on every file.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string; file: string }> },
) {
  const { slug, file } = await params;
  const user = await getSessionUser();
  // A relative Location keeps the redirect on the public host behind Caddy.
  const go = (to: string) => new NextResponse(null, { status: 307, headers: { Location: to } });
  if (!user) return go("/login");
  // /app shows a paused student the friendly paused screen (Rule 3).
  if (user.role !== "admin" && !user.active) return go("/app");
  const found = (await canOpenGuide(user, slug)) ? await readGuideFile(slug, file) : null;
  if (!found) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(new Uint8Array(found.body), {
    headers: {
      "Content-Type": found.type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
