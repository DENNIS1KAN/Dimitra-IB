import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { NavLinks } from "@/components/app/nav-links";
import { Avatar, IconButton, Wordmark } from "@/components/rts/core";
import { LockPanel } from "@/components/rts/learning";
import { getSessionUser } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { initials } from "@/lib/format";
import { unreadForStudent } from "@/lib/messages";
import { studentNavItems } from "@/lib/nav";

// Student shell. Rule 3 lives here: a paused student sees only the friendly
// full-screen state (no module list, no content) on every /app route.
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/admin");

  if (!user.active) {
    return (
      <main
        className="flex min-h-dvh flex-col items-center justify-center gap-8"
        style={{ padding: "24px" }}
      >
        <Wordmark variant="full" style={{ fontSize: 28 }} />
        <LockPanel
          locked
          title="Your access is paused"
          body={
            <>
              Message Dimitra to continue. Your account and progress are safe
              and will be right here when you&rsquo;re back.
            </>
          }
          style={{ maxWidth: 420 }}
        />
      </main>
    );
  }

  const [unreadCount, items] = await Promise.all([unreadForStudent(user.id), studentNavItems(user)]);
  const unread = unreadCount > 0;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* ONE header for every width (SPEC §15.4): the blue nav bar from the
          mockup. Under 1024px the links drop to a scrollable second row. */}
      <header className="lmn-nav">
        <div className="lmn-nav-wrap">
          <Link href="/app" style={{ display: "inline-flex", textDecoration: "none", flex: 1 }}>
            <Wordmark variant="bar" inverse />
          </Link>
          <NavLinks label="Student" items={items} unread={unread} />
          {/* The chip is the identity AND the door to Account (SPEC §15.7 #24). */}
          <Link href="/app/account" aria-label="Account" className="lmn-nav-who">
            <Avatar size="sm" tone="inverse" initials={initials(user.name)} />
          </Link>
          <form action={signOut} style={{ display: "inline-flex" }}>
            <IconButton icon="logout" variant="inverse" label="Sign out" type="submit" size="sm" />
          </form>
        </div>
      </header>

      <div className="flex-1">{children}</div>
    </div>
  );
}
