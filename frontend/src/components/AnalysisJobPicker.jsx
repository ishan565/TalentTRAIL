import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, requestError } from "../lib/api";

export function useAnalysisInputs() {
  const [inputs, setInputs] = useState(null);
  const [jobId, setJobId] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    const resume = api.activeResume().catch((err) => {
      if (err?.response?.status === 404) return null;
      throw err;
    });
    const jobs = api.recommendations().then((matches) => {
      return matches.length ? matches.map(({ job }) => job) : api.allJobs();
    });
    Promise.all([resume, jobs]).then(([activeResume, jobOptions]) => {
      if (ignore) return;
      setInputs({ resumeId: activeResume?.id, jobs: jobOptions });
      setJobId(jobOptions[0]?.id ?? null);
    }).catch((err) => {
      if (!ignore) setError(requestError(err, "Couldn’t load your resume and jobs."));
    });
    return () => { ignore = true; };
  }, [attempt]);

  const retry = () => {
    setError("");
    setAttempt((previous) => previous + 1);
  };
  return { ...inputs, jobId, setJobId, error, retry };
}

export default function AnalysisJobPicker({ inputs, busy, onChange }) {
  if (inputs.error) {
    return (
      <div role="alert" className="flex-1 text-sm text-rose-600 dark:text-rose-300">
        {inputs.error} <button className="underline" onClick={inputs.retry}>Try again</button>
      </div>
    );
  }
  if (!inputs.jobs) return <p role="status" className="flex-1 text-sm">Loading resume and jobs…</p>;

  return (
    <div className="flex-1 space-y-2 text-sm">
      {!inputs.resumeId && <p><Link className="underline" to="/resume">Upload a resume</Link> to get started.</p>}
      {inputs.jobs.length > 0 ? (
        <label className="block">
          Target job
          <select
            className="input mt-1"
            value={inputs.jobId ?? ""}
            disabled={busy}
            onChange={(event) => onChange(Number(event.target.value))}
          >
            {inputs.jobs.map((job) => <option key={job.id} value={job.id}>{job.title} — {job.company}</option>)}
          </select>
        </label>
      ) : (
        <p>Try a <Link className="underline" to="/jobs">job search</Link> to find a role to analyze.</p>
      )}
    </div>
  );
}
