import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { initials } from "@/lib/format";
import { loadProgress } from "@/lib/guide-progress";
import { canOpenGuide, readGuideFile, type GuideSlug } from "@/lib/guides";
import { ADMIN_NAV, studentNavItems } from "@/lib/nav";

// The study guide's page and its files (SPEC §15.7 #28, #29). A route handler
// is not wrapped by app/app/layout.tsx, so access is checked here, on every file.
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
  const found = canOpenGuide(user, slug) ? await readGuideFile(slug, file) : null;
  if (!found) return NextResponse.json({ error: "not found" }, { status: 404 });
  const body =
    file === "index.html"
      ? found.body.toString("utf8").split("<!--boot-->").join(await boot(user, slug as GuideSlug))
      : new Uint8Array(found.body);
  return new NextResponse(body, {
    headers: {
      "Content-Type": found.type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Hands the page who is signed in and what they have done, so the guide opens
 * on their progress without a second request. The app is light only
 * (DESIGN.md), so inside it the guide is too.
 */
async function boot(user: User, slug: GuideSlug) {
  const admin = user.role === "admin";
  const home = admin ? "/admin" : "/app";
  const items = admin ? ADMIN_NAV.slice(0, 3) : await studentNavItems(user);
  const data = {
    home,
    account: admin ? "/admin/settings" : "/app/account",
    initials: initials(user.name),
    nav: items.map((i) => [i.label, i.href, i.href === home]),
    state: await loadProgress(user.id, slug),
  };
  // "<" is escaped, so nothing a person typed can close the script element.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script>document.documentElement.dataset.theme="light";window.RTS_BOOT=${json}</script>`;
}
