"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// DESIGN.md §5 Nav recipe (blue bar; links white at 78%, active white on a
// 16% white pill). One component for both shells: app/app/layout.tsx and
// app/admin/layout.tsx. The items come from lib/nav.ts (SPEC §15.7 #29).
export function NavLinks({
  label,
  items,
  unread = false,
}: {
  label: string;
  items: { href: string; label: string }[];
  unread?: boolean;
}) {
  const pathname = usePathname();
  // The thread page marks everything read as it opens, so the dot is never
  // shown while the student is already there.
  const showDot = unread && !pathname.startsWith("/app/messages");
  const isActive = (href: string) =>
    href === "/app" || href === "/admin"
      ? pathname === href
      : pathname.startsWith(href) ||
        (href === "/app/courses" && pathname.startsWith("/app/modules"));
  return (
    <nav aria-label={label} className="lmn-nav-links" data-many={items.length > 4 || undefined}>
      {items.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className="lmn-nav-link"
            aria-current={active ? "page" : undefined}
          >
            {item.label}
            {item.href === "/app/messages" && showDot && (
              <>
                <span
                  aria-hidden="true"
                  style={{
                    display: "inline-block",
                    width: 8,
                    height: 8,
                    marginLeft: 6,
                    borderRadius: "50%",
                    background: "var(--state-done)",
                  }}
                />
                <span className="sr-only"> (unread)</span>
              </>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
