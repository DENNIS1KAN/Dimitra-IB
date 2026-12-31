import { SettingsForm } from "@/components/admin/settings-form";
import { PasswordForm } from "@/components/app/password-form";
import { Card } from "@/components/rts/core";
import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "../actions";
import { changeTutorPassword } from "./actions";

// /admin/settings: booking_url, clinic note, clinic day and time (SPEC §15.5), and the
// signed-in tutor's own password (§15.7 #30).
export default async function AdminSettings() {
  await requireAdmin();
  const initial = await getSettings();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <h1
        style={{
          margin: 0,
          fontSize: "var(--text-heading-sm)",
          fontWeight: 700,
          letterSpacing: "var(--tracking-heading-sm)",
        }}
      >
        Settings
      </h1>
      <Card padding="20px">
        <SettingsForm action={saveSettings} initial={initial} />
      </Card>
      <Card padding="20px">
        <h2
          style={{
            margin: "0 0 12px",
            fontSize: "var(--text-body-sm)",
            fontWeight: 700,
            letterSpacing: "var(--tracking-body-sm)",
          }}
        >
          Your password
        </h2>
        <PasswordForm action={changeTutorPassword} />
      </Card>
    </div>
  );
}
