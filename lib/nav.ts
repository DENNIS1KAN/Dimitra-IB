import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cohorts, type User } from "@/db/schema";
import { loadStudentAccess } from "./access";
import { getSettings } from "./settings";

export type NavItem = { href: string; label: string };

/**
 * What a student's bar shows (SPEC §15.7 #29). Learn and Messages always;
 * weekly lessons and the schedule only once there is something in them, so a
 * student without a weekly course sees two items and no empty rooms.
 */
export async function studentNavItems(user: User): Promise<NavItem[]> {
  const [access, listed, settings] = await Promise.all([
    loadStudentAccess(user),
    db.select({ id: cohorts.id }).from(cohorts).where(eq(cohorts.isListed, true)).limit(1),
    getSettings(),
  ]);
  const enrolled = access.enrollments.some((e) => e.status !== "ended");
  const items: NavItem[] = [
    { href: "/app", label: "Learn" },
    { href: "/app/messages", label: "Messages" },
  ];
  // Four short labels are what fits a 390px bar without scrolling.
  if (enrolled || listed.length > 0) items.push({ href: "/app/courses", label: "Lessons" });
  if (enrolled || settings.bookingUrl) items.push({ href: "/app/schedule", label: "Schedule" });
  return items;
}

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Home" },
  { href: "/admin/students", label: "Students" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/settings", label: "Settings" },
];
