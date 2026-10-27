/**
 * Push supabase/templates HTML to a hosted Supabase Auth config.
 * Requires SUPABASE_ACCESS_TOKEN. Optional PROJECT_REF (defaults to Ainiconva).
 */
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const templates = join(root, "supabase", "templates");
const projectRef = process.env.PROJECT_REF || "tbynfezctaigvtyqkkll";
const token = process.env.SUPABASE_ACCESS_TOKEN;

if (!token) {
  console.error("Set SUPABASE_ACCESS_TOKEN (https://supabase.com/dashboard/account/tokens).");
  process.exit(1);
}

async function html(name) {
  return readFile(join(templates, name), "utf8");
}

const body = {
  mailer_subjects_confirmation: "Confirm your Ainiconva account",
  mailer_templates_confirmation_content: await html("confirmation.html"),
  mailer_subjects_invite: "You are invited to Ainiconva",
  mailer_templates_invite_content: await html("invite.html"),
  mailer_subjects_magic_link: "Your Ainiconva sign-in code",
  mailer_templates_magic_link_content: await html("magic_link.html"),
  mailer_subjects_email_change: "Confirm your new Ainiconva email",
  mailer_templates_email_change_content: await html("email_change.html"),
  mailer_subjects_recovery: "Reset your Ainiconva password",
  mailer_templates_recovery_content: await html("recovery.html"),
  mailer_subjects_reauthentication: "{{ .Token }} is your Ainiconva verification code",
  mailer_templates_reauthentication_content: await html("reauthentication.html"),
  mailer_notifications_password_changed_enabled: true,
  mailer_subjects_password_changed_notification: "Your Ainiconva password was changed",
  mailer_templates_password_changed_notification_content: await html("password_changed.html"),
  mailer_notifications_email_changed_enabled: true,
  mailer_subjects_email_changed_notification: "Your Ainiconva email address was changed",
  mailer_templates_email_changed_notification_content: await html("email_changed.html"),
  mailer_notifications_mfa_factor_enrolled_enabled: true,
  mailer_subjects_mfa_factor_enrolled_notification:
    "A verification method was added to your Ainiconva account",
  mailer_templates_mfa_factor_enrolled_notification_content: await html("mfa_enrolled.html"),
  mailer_notifications_mfa_factor_unenrolled_enabled: true,
  mailer_subjects_mfa_factor_unenrolled_notification:
    "A verification method was removed from your Ainiconva account",
  mailer_templates_mfa_factor_unenrolled_notification_content: await html("mfa_unenrolled.html"),
};

const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
  method: "PATCH",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(body),
});

if (!res.ok) {
  console.error(res.status, await res.text());
  process.exit(1);
}

console.log(`Updated Auth email templates for ${projectRef}.`);
