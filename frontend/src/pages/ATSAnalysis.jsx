import { useState } from "react";
import { api, requestError } from "../lib/api";
import AnalysisJobPicker, { useAnalysisInputs } from "../components/AnalysisJobPicker";
import ATSScoreCard from "../components/ATSScoreCard";

export default function ATSAnalysis() {
  const inputs = useAnalysisInputs();
  const { resumeId, jobId } = inputs;
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    if (!resumeId || !jobId) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await api.atsScore(resumeId, jobId));
    } catch (err) {
      setError(requestError(err, "Couldn’t complete the request. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="section-title">ATS Analysis</h1>

      <div className="card flex flex-wrap items-end gap-3">
        <AnalysisJobPicker inputs={inputs} busy={busy} onChange={(id) => {
          inputs.setJobId(id);
          setError("");
          setResult(null);
        }} />
        <button
          className="btn"
          onClick={run}
          disabled={busy || !resumeId || !jobId}
        >
          {busy ? "Scoring…" : "Score"}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      {result && <ATSScoreCard result={result} />}
    </div>
  );
}
