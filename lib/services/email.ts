import { Resend } from "resend";

let resend: Resend | null = null;

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

/** Sends a simple branded email. No-op (returns false) when Resend isn't configured. */
export async function sendEmail(to: string, subject: string, heading: string, paragraphs: string[], cta?: { label: string; href: string }) {
  if (!emailEnabled()) return false;
  resend ??= new Resend(process.env.RESEND_API_KEY);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:auto;padding:24px;color:#111">
  <div style="font-weight:800;font-size:20px;color:#6d4aff">PlaceU</div>
  <h2 style="margin:16px 0 8px">${escapeHtml(heading)}</h2>
  ${paragraphs.map((p) => `<p style="line-height:1.6;margin:8px 0">${escapeHtml(p)}</p>`).join("")}
  ${cta ? `<p style="margin-top:20px"><a href="${appUrl}${cta.href}" style="background:#6d4aff;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(cta.label)}</a></p>` : ""}
</div>`;
  try {
    await resend.emails.send({ from: process.env.EMAIL_FROM!, to, subject, html });
    return true;
  } catch (e) {
    console.warn("[email] send failed", e);
    return false;
  }
}
