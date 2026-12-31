import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { NavLinks } from "@/components/app/nav-links";
import { Avatar, IconButton, Wordmark } from "@/components/rts/core";
import { getSessionUser } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { initials } from "@/lib/format";
import { unreadForTutor } from "@/lib/messages";
import { ADMIN_NAV } from "@/lib/nav";

// Admin shell (SPEC §15.7 #23, #29): exactly five items (lib/nav.ts).
// Students get redirected to /app; logged-out users to /login.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/app");

  const unread = await unreadForTutor();
  const nav = ADMIN_NAV.map((n) =>
    n.href === "/admin/messages" && unread > 0 ? { ...n, label: `Messages · ${unread}` } : n,
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="lmn-nav">
        <div className="lmn-nav-wrap">
          <Link
            href="/admin"
            style={{ display: "inline-flex", alignItems: "center", gap: 12, textDecoration: "none", flex: 1 }}
          >
            <Wordmark variant="bar" inverse />
            <span className="lmn-nav-label">Tutor</span>
          </Link>
          <NavLinks label="Tutor" items={nav} />
          {/* Identity is the initials chip alone (SPEC §15.7 #14). */}
          <span className="lmn-nav-who">
            <Avatar size="sm" tone="inverse" initials={initials(user.name)} />
          </span>
          <form action={signOut} style={{ display: "inline-flex" }}>
            <IconButton icon="logout" variant="inverse" label="Sign out" type="submit" size="sm" />
          </form>
        </div>
      </header>
      <main style={{ maxWidth: 1040, margin: "0 auto", padding: "24px 20px 64px", width: "100%" }}>
        {children}
      </main>
    </div>
  );
}
