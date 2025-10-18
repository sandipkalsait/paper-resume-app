
import React, { useEffect, useState } from "react";
import type { JSX } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useParams, useLocation, Link, Navigate } from "react-router-dom";
import type { ResumeData, Education, Experience } from "./types";
import { STORAGE_KEY, buildPrintableHTML } from "./utils/helpers";
import { defaultResume } from "./data/defaultResume";
import ResumePreview from "./components/ResumePreview";
import ResumeFullScreen from "./components/Resume"; // expects default export ResumeFullScreen
import { v4 as uuidv4 } from "uuid";

type FieldType = "text" | "textarea";

interface FieldSchema<T = any> {
  key: keyof T;
  label: string;
  type?: FieldType;
  placeholder?: string;
}

const personalSchema: FieldSchema<ResumeData>[] = [
  { key: "fullName", label: "Full Name", type: "text" },
  { key: "title", label: "Title", type: "text" },
  { key: "location", label: "Location", type: "text" },
  { key: "email", label: "Email", type: "text" },
  { key: "phone", label: "Phone", type: "text" },
  { key: "summary", label: "Professional Summary", type: "textarea" },
];

export default function App(): JSX.Element {
  // keep the app-level resume state here (single source of truth)
  const [data, setData] = useState<ResumeData>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...defaultResume(), ...JSON.parse(raw) };
    } catch {
      /* ignore parse errors */
    }
    return { ...defaultResume(), id: uuidv4() };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore storage errors */
    }
  }, [data]);

  /* ----- editor helpers ----- */
  const setField = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => {
    setData((d) => ({ ...d, [key]: value }));
  };

  const addListItem = <T extends Education | Experience>(key: "education" | "experience", template: T) => {
    setData((d) => ({ ...d, [key]: [...d[key], { ...template, id: uuidv4() }] }));
  };

  const updateListItem = <T extends Education | Experience>(key: "education" | "experience", id: string, patch: Partial<T>) => {
    setData((d) => ({ ...d, [key]: d[key].map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
  };

  const removeListItem = (key: "education" | "experience", id: string) => {
    setData((d) => ({ ...d, [key]: d[key].filter((item) => item.id !== id) }));
  };

  const setSkillsFromString = (s: string) =>
    setData((d) => ({ ...d, skills: s.split(",").map((x) => x.trim()).filter(Boolean) }));

  const resetToDefault = () => setData({ ...defaultResume(), id: uuidv4() });

  const createNewResume = () => setData({ ...defaultResume(), id: uuidv4() });

  const openPrintableWindow = (autoPrint = false) => {
    const html = buildPrintableHTML(data);
    const w = window.open("", "_blank", "noopener,noreferrer");
    if (!w) {
      alert("Unable to open new window. Allow popups.");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    if (autoPrint) setTimeout(() => w.print(), 300);
  };

  /* ----- Routes components ----- */

  // Main editor + preview - exported inside route for router context
  function EditorPage() {
    const navigate = useNavigate();

    return (
      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column - editor */}
          <section className="lg:col-span-5 bg-white rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Resume Editor</h2>
              <div className="text-sm text-gray-500">Live updates on the right</div>
            </div>

            <div className="mt-4 space-y-4">
              {/* Personal */}
              {personalSchema.map((field) => (
                <div key={String(field.key)}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                  {field.type === "textarea" ? (
                    <textarea
                      value={data[field.key] as string}
                      onChange={(e) => setField(field.key, e.target.value)}
                      className="w-full rounded-md border-gray-200 px-3 py-2 shadow-sm min-h-[80px]"
                    />
                  ) : (
                    <input
                      type="text"
                      value={data[field.key] as string}
                      onChange={(e) => setField(field.key, e.target.value)}
                      className="w-full rounded-md border-gray-200 px-3 py-2 shadow-sm"
                    />
                  )}
                </div>
              ))}

              {/* Dynamic Lists */}
              {["education", "experience"].map((section) => (
                <div key={section}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-md font-medium">{section.charAt(0).toUpperCase() + section.slice(1)}</h3>
                    <button
                      onClick={() =>
                        addListItem(
                          section as "education" | "experience",
                          section === "education"
                            ? { school: "", degree: "", start: "", end: "", details: "", id: "" }
                            : { company: "", position: "", start: "", end: "", details: "", id: "" }
                        )
                      }
                      className="text-sm px-2 py-1 border rounded-md"
                    >
                      + Add
                    </button>
                  </div>

                  <div className="space-y-3">
                    {data[section as "education" | "experience"].map((item) => (
                      <div key={item.id} className="p-3 rounded-md border border-gray-100">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 grid gap-2">
                            {Object.keys(item)
                              .filter((k) => k !== "id")
                              .map((k) => (
                                <input
                                  key={k}
                                  placeholder={k.charAt(0).toUpperCase() + k.slice(1)}
                                  value={(item as any)[k]}
                                  onChange={(e) => updateListItem(section as "education" | "experience", item.id, { [k]: e.target.value })}
                                  className="w-full rounded-md border-gray-200 px-2 py-1"
                                />
                              ))}
                          </div>

                          <div className="flex-shrink-0">
                            <button
                              onClick={() => removeListItem(section as "education" | "experience", item.id)}
                              className="text-xs text-red-600 px-2 py-1 rounded-md border"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Skills */}
              <div>
                <label className="block text-sm text-gray-700 mb-1">Skills (comma separated)</label>
                <input
                  value={data.skills.join(", ")}
                  onChange={(e) => setSkillsFromString(e.target.value)}
                  className="w-full rounded-md border-gray-200 px-3 py-2 shadow-sm"
                  placeholder="e.g. React, TypeScript, Node.js"
                />
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(JSON.stringify(data, null, 2));
                    alert("JSON copied.");
                  }}
                  className="px-3 py-2 border rounded-md text-sm"
                >
                  Copy JSON
                </button>

                <button
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `resume-${data.id}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-3 py-2 border rounded-md text-sm"
                >
                  Download JSON
                </button>

                <button onClick={resetToDefault} className="ml-auto px-3 py-2 bg-red-50 text-red-700 border rounded-md text-sm">
                  Reset
                </button>
              </div>
            </div>
          </section>

          {/* Right column - preview */}
          <section className="lg:col-span-7">
            <div className="flex flex-col gap-4">
              <div className="bg-white rounded-lg p-4 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-500">Preview</div>
                  <div className="text-xs text-gray-400">Updates in real time</div>
                </div>

                <div className="flex items-center gap-3">
                  {/* navigate to in-app route for full page */}
                  <button
                    onClick={() => navigateToResume(navigate, data.id)}
                    className="px-3 py-1 rounded-md border text-sm"
                  >
                    Open Full Page
                  </button>

                  {/* printable window / triggers print */}
                  <button
                    onClick={() => openPrintableWindow(true)}
                    className="px-3 py-1 rounded-md bg-blue-600 text-white text-sm"
                  >
                    Download PDF
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <ResumePreview data={data} />
              </div>

              <div className="text-sm text-gray-500">
                Tip: Use the "Open Full Page" button to edit the resume in full-screen.
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  // helper to navigate to /resume/:id
  function navigateToResume(navigate: (to: string) => void, id: string) {
    navigate(`/resume/${id}`);
  }

  // Route that renders the full-screen resume — keeps state in sync with App
  function ResumeRoute() {
    const { id } = useParams<{ id: string }>();
    const location = useLocation();
    const navigate = useNavigate();

    useEffect(() => {
      if (!id) return;
      // if URL id differs from current data, attempt to load from storage
      if (id !== data.id) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as ResumeData;
            if (parsed && parsed.id === id) {
              setData(parsed);
              return;
            }
          }
        } catch {
          // ignore parse errors
        }
        // if not found in storage, leave current resume but show trivial notice via history state trick:
        // (We avoid overwriting user work unexpectedly.)
        // Optionally we could create a new empty resume with this id — skipping for safety.
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    // Provide onClose that navigates back to editor
    const handleClose = () => {
      navigate(-1); // go back
    };

    return (
      <div>
        <ResumeFullScreen
          data={data}
          onChange={(next) => setData(next)}
          onClose={handleClose}
        />
      </div>
    );
  }

  // App shell + Router
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50 text-gray-800 antialiased">
        <header className="max-w-6xl mx-auto p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center text-xl font-semibold">PR</div>
            <div>
              <div className="font-bold text-lg">Paper Resume App</div>
              <div className="text-sm text-gray-500">Lightweight resume builder</div>
            </div>
          </div>

          <nav className="flex items-center gap-3">
            <Link to="/" className="px-3 py-1 rounded-md text-sm hover:opacity-90">Home</Link>
            <Link to="/editor" className="bg-white px-3 py-1 rounded-md shadow-sm text-sm">Editor</Link>
            {/* deep link — copyable URL */}
            <a
              href={`/resume/${data.id}`}
              className="text-sm px-3 py-1 rounded-md border"
              onClick={(e) => {
                // prevent full page reload when clicked — let Router handle it
                e.preventDefault();
                // use history navigation to route within app
                window.history.pushState({}, "", `/resume/${data.id}`);
                // trigger a small popstate event to let Router handle the new URL
                window.dispatchEvent(new PopStateEvent("popstate"));
              }}
              title="Open resume route"
            >
              /resume/{data.id.slice(0, 8)}
            </a>
          </nav>
        </header>

        <Routes>
          <Route path="/" element={<Navigate to="/editor" replace />} />
          <Route
            path="/editor"
            element={<EditorPage />}
          />
          <Route path="/resume/:id" element={<ResumeRoute />} />
        </Routes>

        <footer className="max-w-7xl mx-auto text-center text-xs text-gray-400 p-6">
          Built by{" "}
          <a href="https://github.com/sandipkalsait/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
            @SandipKalsait
          </a>{" "}
          · Local Resume Builder
        </footer>
      </div>
    </BrowserRouter>
  );
}
