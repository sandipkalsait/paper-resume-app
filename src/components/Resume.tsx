
import React, { useCallback, useEffect, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import type { JSX } from "react";
import type { ResumeData, Education, Experience } from "../types";
import { buildPrintableHTML, STORAGE_KEY } from "../utils/helpers";


interface ResumeProps {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  onClose?: () => void;
}

/* ---------------- InlineEdit ---------------- */

function InlineEdit({
  value,
  onChange,
  className = "",
  singleLine = false,
  placeholder = "",
  "data-qa": dataQa,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  singleLine?: boolean;
  placeholder?: string;
  "data-qa"?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // keep DOM in sync if parent updates value programmatically
    if (!ref.current) return;
    const currentText = ref.current.innerText ?? "";
    if (currentText !== (value ?? "")) {
      // preserve placeholder style if empty
      if (!value) {
        ref.current.innerHTML = `<span class="text-gray-400">${escapeHtml(placeholder)}</span>`;
      } else {
        ref.current.innerText = value;
      }
    }
  }, [value, placeholder]);

  const handleInput = () => {
    if (!ref.current) return;
    let text = ref.current.innerText ?? "";
    if (singleLine) {
      // remove newlines and normalize whitespace
      text = text.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      // keep DOM content consistent with cleaned text
      if (ref.current.innerText !== text) ref.current.innerText = text;
    }
    onChange(text);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (singleLine && e.key === "Enter") {
      e.preventDefault();
      (e.target as HTMLElement).blur();
    }
  };

  return (
    <div
      ref={ref}
      role="textbox"
      aria-multiline={!singleLine}
      contentEditable
      suppressContentEditableWarning
      onInput={handleInput}
      onBlur={handleInput}
      onKeyDown={onKeyDown}
      data-qa={dataQa}
      className={`outline-none ${className}`}
      // initial innerHTML managed by effect above; set minimal value to avoid React warnings
      dangerouslySetInnerHTML={{ __html: value ? escapeHtml(value) : `<span class="text-gray-400">${escapeHtml(placeholder)}</span>` }}
    />
  );
}

/* Small helper to escape HTML safely */
function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* ---------------- ResumeFullScreen ---------------- */

export default function ResumeFullScreen({ data, onChange, onClose }: ResumeProps): JSX.Element {
  const saveTimerRef = useRef<number | null>(null);
  const lastSavedJsonRef = useRef<string | null>(null);

  /* Save to localStorage (debounced) whenever `data` changes */
  useEffect(() => {
    // Avoid scheduling if nothing changed vs last saved
    const json = JSON.stringify(data);
    if (lastSavedJsonRef.current === json) return;

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    // debounce save: 400ms
    saveTimerRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, json);
        lastSavedJsonRef.current = json;
      } catch {
        // ignore storage errors
      } finally {
        saveTimerRef.current = null;
      }
    }, 400);

    // cleanup on unmount
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [data]);

  /* Listen for storage events — if another tab updated the same resume id,
     pull changes and notify parent via onChange */
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      if (!e.newValue) return;

      try {
        const parsed = JSON.parse(e.newValue) as ResumeData;
        if (!parsed || typeof parsed !== "object") return;
        // Only apply if same resume id and content actually differs
        if (parsed.id === data.id) {
          const currentJson = JSON.stringify(data);
          const incomingJson = JSON.stringify(parsed);
          if (incomingJson !== currentJson) {
            // notify parent to update state
            onChange(parsed);
            lastSavedJsonRef.current = incomingJson;
          }
        }
      } catch {
        // ignore parse errors
      }
    };

    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [data, onChange]);

  /* ---------- Updaters that forward changes to parent ---------- */

  const updateField = useCallback(
    <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
      onChange({ ...data, [key]: value });
    },
    [data, onChange]
  );

  const updateListItem = useCallback(
    <T extends Education | Experience>(key: "education" | "experience", id: string, patch: Partial<T>) => {
      const next = {
        ...data,
        [key]: data[key].map((item) => (item.id === id ? { ...item, ...patch } : item)),
      } as ResumeData;
      onChange(next);
    },
    [data, onChange]
  );

  const addListItem = useCallback(
    (key: "education" | "experience") => {
      if (key === "education") {
        const template: Education = {
          id: uuidv4(),
          school: "",
          degree: "",
          start: "",
          end: "",
          details: "",
        };
        const next = { ...data, education: [...data.education, template] };
        onChange(next);
        // immediate persist for new item (helps sync)
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); lastSavedJsonRef.current = JSON.stringify(next); } catch {}
      } else {
        const template: Experience = {
          id: uuidv4(),
          company: "",
          position: "",
          start: "",
          end: "",
          details: "",
        };
        const next = { ...data, experience: [...data.experience, template] };
        onChange(next);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); lastSavedJsonRef.current = JSON.stringify(next); } catch {}
      }
    },
    [data, onChange]
  );

  const removeListItem = useCallback(
    (key: "education" | "experience", id: string) => {
      const next = { ...data, [key]: data[key].filter((i) => i.id !== id) } as ResumeData;
      onChange(next);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); lastSavedJsonRef.current = JSON.stringify(next); } catch {}
    },
    [data, onChange]
  );

  const setSkillsFromString = useCallback(
    (s: string) => {
      onChange({ ...data, skills: s.split(",").map((x) => x.trim()).filter(Boolean) });
    },
    [data, onChange]
  );

  const duplicateResume = useCallback(() => {
    const dup = { ...data, id: uuidv4() };
    // persist duplicate immediately and notify parent
    onChange(dup);
    try {
      const json = JSON.stringify(dup);
      localStorage.setItem(STORAGE_KEY, json);
      lastSavedJsonRef.current = json;
    } catch {
      // ignore storage errors
    }
    alert("Duplicate created with new Resume ID.");
  }, [data, onChange]);

  const exportJSON = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-${data.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const copyIdToClipboard = useCallback(() => {
    navigator.clipboard?.writeText(data.id);
    alert(`Resume ID copied: ${data.id}`);
  }, [data]);

  const openFullPage = useCallback(
    (autoPrint = false) => {
      const html = buildPrintableHTML(data);
      const w = window.open("", "_blank", "noopener,noreferrer");
      if (!w) {
        alert("Unable to open new window. Please allow popups for this site.");
        return;
      }
      w.document.open();
      w.document.write(html);
      w.document.close();
      if (autoPrint) setTimeout(() => w.print(), 300);
    },
    [data]
  );

  const printPDF = useCallback(() => openFullPage(true), [openFullPage]);

  const onCopyJSONToClipboard = useCallback(() => {
    try {
      navigator.clipboard?.writeText(JSON.stringify(data, null, 2));
      alert("Resume JSON copied to clipboard.");
    } catch {
      alert("Copy failed.");
    }
  }, [data]);

  /* ---------------- Render ---------------- */

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 overflow-auto antialiased">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-start gap-4 justify-between mb-4">
          <div>
            <div className="text-xs text-gray-500">Full-page Resume</div>
            <div className="text-sm text-gray-400">Direct edit — changes saved live</div>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={copyIdToClipboard} className="text-xs px-3 py-1 border rounded-md bg-white" title="Copy Resume ID">
              ID: <span className="font-mono ml-2 text-sm">{data.id.slice(0, 8)}</span>
            </button>

            <button onClick={exportJSON} className="text-xs px-3 py-1 border rounded-md bg-white" title="Export JSON">Export JSON</button>

            <button onClick={onCopyJSONToClipboard} className="text-xs px-3 py-1 border rounded-md bg-white" title="Copy JSON to clipboard">Copy JSON</button>

            <button onClick={duplicateResume} className="text-xs px-3 py-1 border rounded-md bg-white" title="Duplicate resume (new ID)">Duplicate</button>

            <button onClick={() => openFullPage(false)} className="text-xs px-3 py-1 border rounded-md bg-white" title="Open printable full page">Open Full Page</button>

            <button onClick={() => printPDF()} className="text-xs px-3 py-1 rounded-md bg-blue-600 text-white" title="Download / Print">Download PDF</button>

            <button onClick={() => onClose?.()} className="text-xs px-3 py-1 rounded-md border bg-white" title="Close preview">Close</button>
          </div>
        </div>

        <div className="bg-white rounded-md shadow p-6 print:p-0 print:shadow-none print:border-0">
          <header className="mb-6">
            <h1 className="text-3xl font-bold">
              <InlineEdit value={data.fullName} onChange={(v) => updateField("fullName", v)} singleLine className="text-3xl font-bold" placeholder="Full name" data-qa="fullName" />
            </h1>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-2">
              <div className="text-sm text-gray-600">
                <InlineEdit value={data.title} onChange={(v) => updateField("title", v)} singleLine className="text-sm text-gray-600" placeholder="Title (e.g., Software Engineer)" data-qa="title" />
              </div>

              <div className="text-sm text-gray-500 flex items-center gap-2">
                <InlineEdit value={data.email} onChange={(v) => updateField("email", v)} singleLine className="text-sm text-gray-500" placeholder="email@example.com" data-qa="email" />
                <span className="mx-2">•</span>
                <InlineEdit value={data.phone} onChange={(v) => updateField("phone", v)} singleLine className="text-sm text-gray-500" placeholder="+1 555 555 555" data-qa="phone" />
                <span className="mx-2">•</span>
                <InlineEdit value={data.location} onChange={(v) => updateField("location", v)} singleLine className="text-sm text-gray-500" placeholder="City, Country" data-qa="location" />
              </div>
            </div>

            <div className="text-xs text-gray-400 mt-1">Resume ID: <span className="font-mono">{data.id}</span></div>
          </header>

          <main className="space-y-6">
            <section>
              <h3 className="font-semibold text-md mb-1">Summary</h3>
              <div className="text-sm text-gray-700 whitespace-pre-line">
                <InlineEdit value={data.summary} onChange={(v) => updateField("summary", v)} singleLine={false} className="min-h-[80px] text-sm text-gray-700" placeholder="Add a short professional summary..." data-qa="summary" />
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-md">Experience</h3>
                <div className="flex items-center gap-2">
                  <button onClick={() => addListItem("experience")} className="text-sm px-2 py-1 border rounded-md bg-white" title="Add experience">+ Add</button>
                </div>
              </div>

              <div className="space-y-4">
                {data.experience.map((exp) => (
                  <div key={exp.id} className="p-3 rounded-md border border-gray-100">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="font-medium">
                              <InlineEdit value={exp.position} onChange={(v) => updateListItem("experience", exp.id, { position: v })} singleLine className="font-medium" placeholder="Position" data-qa={`exp-position-${exp.id}`} />
                            </div>
                            <div className="text-sm text-gray-600">
                              <InlineEdit value={exp.company} onChange={(v) => updateListItem("experience", exp.id, { company: v })} singleLine className="text-sm text-gray-600" placeholder="Company" data-qa={`exp-company-${exp.id}`} />
                            </div>
                          </div>

                          <div className="text-sm text-gray-500 whitespace-nowrap">
                            <InlineEdit value={exp.start} onChange={(v) => updateListItem("experience", exp.id, { start: v })} singleLine className="text-sm text-gray-500" placeholder="Start" data-qa={`exp-start-${exp.id}`} />
                            <span className="mx-2">—</span>
                            <InlineEdit value={exp.end} onChange={(v) => updateListItem("experience", exp.id, { end: v })} singleLine className="text-sm text-gray-500" placeholder="End" data-qa={`exp-end-${exp.id}`} />
                          </div>
                        </div>

                        {exp.details ? (
                          <p className="text-sm text-gray-700 mt-2">
                            <InlineEdit value={exp.details} onChange={(v) => updateListItem("experience", exp.id, { details: v })} singleLine={false} className="text-sm text-gray-700" placeholder="Describe responsibilities and achievements..." data-qa={`exp-details-${exp.id}`} />
                          </p>
                        ) : (
                          <p className="text-sm text-gray-400 mt-2 italic">
                            <InlineEdit value={exp.details ?? ""} onChange={(v) => updateListItem("experience", exp.id, { details: v })} singleLine={false} className="text-sm text-gray-400" placeholder="Click to add details..." data-qa={`exp-details-empty-${exp.id}`} />
                          </p>
                        )}
                      </div>

                      <div className="flex-shrink-0 self-start">
                        <button onClick={() => removeListItem("experience", exp.id)} className="text-xs text-red-600 px-2 py-1 rounded-md border bg-white">Remove</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-md">Education</h3>
                <button onClick={() => addListItem("education")} className="text-sm px-2 py-1 border rounded-md bg-white">+ Add</button>
              </div>

              <div className="space-y-4">
                {data.education.map((edu) => (
                  <div key={edu.id} className="p-3 rounded-md border border-gray-100">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-4">
                          <div>
                            <div className="font-medium">
                              <InlineEdit value={edu.degree} onChange={(v) => updateListItem("education", edu.id, { degree: v })} singleLine className="font-medium" placeholder="Degree" data-qa={`edu-degree-${edu.id}`} />
                            </div>
                            <div className="text-sm text-gray-600">
                              <InlineEdit value={edu.school} onChange={(v) => updateListItem("education", edu.id, { school: v })} singleLine className="text-sm text-gray-600" placeholder="School" data-qa={`edu-school-${edu.id}`} />
                            </div>
                          </div>

                          <div className="text-sm text-gray-500 whitespace-nowrap">
                            <InlineEdit value={edu.start} onChange={(v) => updateListItem("education", edu.id, { start: v })} singleLine className="text-sm text-gray-500" placeholder="Start" data-qa={`edu-start-${edu.id}`} />
                            <span className="mx-2">—</span>
                            <InlineEdit value={edu.end} onChange={(v) => updateListItem("education", edu.id, { end: v })} singleLine className="text-sm text-gray-500" placeholder="End" data-qa={`edu-end-${edu.id}`} />
                          </div>
                        </div>

                        {edu.details ? (
                          <p className="text-sm text-gray-700 mt-2">
                            <InlineEdit value={edu.details} onChange={(v) => updateListItem("education", edu.id, { details: v })} singleLine={false} className="text-sm text-gray-700" placeholder="Describe coursework, honors, or relevant details..." data-qa={`edu-details-${edu.id}`} />
                          </p>
                        ) : (
                          <p className="text-sm text-gray-400 mt-2 italic">
                            <InlineEdit value={edu.details ?? ""} onChange={(v) => updateListItem("education", edu.id, { details: v })} singleLine={false} className="text-sm text-gray-400" placeholder="Click to add details..." data-qa={`edu-details-empty-${edu.id}`} />
                          </p>
                        )}
                      </div>

                      <div className="flex-shrink-0 self-start">
                        <button onClick={() => removeListItem("education", edu.id)} className="text-xs text-red-600 px-2 py-1 rounded-md border bg-white">Remove</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-md mb-2">Skills</h3>
              <div className="flex flex-wrap gap-2 items-center">
                {data.skills.map((s, i) => (
                  <div key={i} className="text-xs px-2 py-1 rounded border text-gray-700 flex items-center gap-2">
                    <InlineEdit value={s} onChange={(v) => { const skills = [...data.skills]; skills[i] = v; onChange({ ...data, skills }); }} singleLine className="text-xs" placeholder="Skill" data-qa={`skill-${i}`} />
                    <button onClick={() => { const skills = data.skills.filter((_, idx) => idx !== i); onChange({ ...data, skills }); }} className="text-xs text-red-600 px-1 py-0.5 rounded border bg-white" title="Remove skill">✕</button>
                  </div>
                ))}

                <div className="flex items-center gap-2">
                  <input type="text" placeholder="Add skill and press Enter" className="text-sm rounded-md border-gray-200 px-2 py-1" onKeyDown={(e) => {
                    const el = e.currentTarget as HTMLInputElement;
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const v = el.value.trim();
                      if (v) {
                        onChange({ ...data, skills: [...data.skills, v] });
                        el.value = "";
                      }
                    }
                  }} />
                </div>
              </div>
            </section>
          </main>
        </div>

        <div className="mt-6 text-xs text-gray-500">Tip: Click any text to edit directly. Changes are saved live to the parent.</div>
      </div>
    </div>
  );
}
