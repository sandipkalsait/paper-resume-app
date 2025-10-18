import { type ResumeData } from '../types';

export const uid = (prefix = "") =>
  `${prefix}${Math.random().toString(36).slice(2, 9)}`;

export const STORAGE_KEY = "paper_resume_app_v1";

/* ---------- Utility: simple HTML escape ---------- */
export function escapeHtml(str: string) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ---------- Printable HTML builder ---------- */
export function buildPrintableHTML(data: ResumeData): string {
  // Minimal inline styles to ensure print looks correct even without Tailwind in the new window.
  const inlineStyles = `
    body { font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial; color: #111827; padding: 24px; }
    .container { max-width: 800px; margin: 0 auto; }
    .header { margin-bottom: 8px; }
    .name { font-size: 28px; font-weight: 700; }
    .muted { color: #6b7280; font-size: 13px; }
    .section { margin-top: 18px; }
    .section h3 { font-size: 14px; margin-bottom: 6px; font-weight: 600; }
    .job { margin-bottom: 10px; }
    .skills { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; }
    .skill { font-size:12px; border:1px solid #e5e7eb; padding:4px 8px; border-radius:6px; }
    pre { white-space: pre-wrap; font-family: inherit; }
    @media print {
      body { padding: 0.6in; }
    }
  `;

  const skillsHtml = (data.skills || []).map((s) => `<span class="skill">${escapeHtml(s)}</span>`).join("");

  const experienceHtml = (data.experience || [])
    .map(
      (e) => `
    <div class="job">
      <div style="display:flex; justify-content:space-between;">
        <div>
          <div style="font-weight:600;">${escapeHtml(e.position || "")}</div>
          <div class="muted">${escapeHtml(e.company || "")}</div>
        </div>
        <div class="muted">${escapeHtml(e.start || "")} — ${escapeHtml(e.end || "")}</div>
      </div>
      ${e.details ? `<div style="margin-top:6px;">${escapeHtml(e.details)}</div>` : ""}
    </div>
  `,
    )
    .join("");

  const educationHtml = (data.education || [])
    .map(
      (edu) => `
    <div class="job">
      <div style="display:flex; justify-content:space-between;">
        <div>
          <div style="font-weight:600;">${escapeHtml(edu.degree || "")}</div>
          <div class="muted">${escapeHtml(edu.school || "")}</div>
        </div>
        <div class="muted">${escapeHtml(edu.start || "")} — ${escapeHtml(edu.end || "")}</div>
      </div>
      ${edu.details ? `<div style="margin-top:6px;">${escapeHtml(edu.details)}</div>` : ""}
    </div>
  `,
    )
    .join("");

  const html = `
  <!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(data.fullName)} - Resume</title>
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <style>${inlineStyles}</style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="name">${escapeHtml(data.fullName || "")}</div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
            <div class="muted">${escapeHtml(data.title || "")}</div>
            <div class="muted">
              ${escapeHtml(data.email || "")} • ${escapeHtml(data.phone || "")} • ${escapeHtml(data.location || "")}
            </div>
          </div>
        </div>

        <div class="section">
          <h3>Summary</h3>
          <pre>${escapeHtml(data.summary || "")}</pre>
        </div>

        <div class="section">
          <h3>Experience</h3>
          ${experienceHtml}
        </div>

        <div class="section">
          <h3>Education</h3>
          ${educationHtml}
        </div>

        <div class="section">
          <h3>Skills</h3>
          <div class="skills">${skillsHtml}</div>
        </div>
      </div>

      <script>
        // Auto-trigger print if opened with autoPrint flag - host page will call print() after writing this document.
      </script>
    </body>
  </html>
  `;

  return html;
}