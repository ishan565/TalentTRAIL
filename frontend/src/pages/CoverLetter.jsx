import { useState } from "react";
import { api, requestError } from "../lib/api";
import AnalysisJobPicker, { useAnalysisInputs } from "../components/AnalysisJobPicker";

const COMPANY_TYPES = ["startup", "faang", "enterprise", "ai"];

export default function CoverLetter() {
  const inputs = useAnalysisInputs();
  const { resumeId, jobId } = inputs;
  const [companyType, setCompanyType] = useState("startup");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    if (!resumeId || !jobId) return;
    setBusy(true);
    setError("");
    setContent("");
    try {
      const res = await api.coverLetter(resumeId, jobId, companyType);
      setContent(res.content);
    } catch (err) {
      setError(requestError(err, "Couldn’t complete the request. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const download = () => {
    const blob = new Blob([content], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cover-letter.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="section-title">Cover Letter Generator</h1>
      <div className="card flex flex-wrap items-end gap-3">
        <AnalysisJobPicker inputs={inputs} busy={busy} onChange={(id) => {
          inputs.setJobId(id);
          setError("");
          setContent("");
        }} />
        <div>
          <label className="text-sm text-slate-500 dark:text-slate-300">Company type</label>
          <select
            className="input mt-1"
            value={companyType}
            disabled={busy}
            onChange={(e) => { setCompanyType(e.target.value); setContent(""); }}
          >
            {COMPANY_TYPES.map((c) => (
              <option key={c} value={c}>
                {c.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <button
          className="btn"
          onClick={generate}
          disabled={busy || !resumeId || !jobId}
        >
          {busy ? "Generating…" : "Generate"}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      {content && (
        <div className="card space-y-3">
          <textarea
            className="input h-80 font-mono text-sm"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <button className="btn-ghost" onClick={download}>
            Download
          </button>
        </div>
      )}
    </div>
  );
}
