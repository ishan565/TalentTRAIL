import { useEffect, useState } from "react";
import { api, requestError } from "../lib/api";
import JobCard from "../components/JobCard";

export default function Recommendations() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api.recommendations().then((result) => { if (!ignore) setJobs(result); }).catch((err) => {
      if (!ignore) setError(requestError(err, "Couldn’t load recommendations."));
    });
    return () => { ignore = true; };
  }, [attempt]);

  return (
    <div className="space-y-6">
      <h1 className="section-title">Recommended Jobs</h1>
      {error && <p role="alert">{error} <button className="underline" onClick={() => { setError(""); setAttempt((n) => n + 1); }}>Try again</button></p>}
      {!jobs && !error && <p role="status">Loading recommendations…</p>}
      {jobs?.length === 0 && (
        <p className="text-slate-500">
          Run a job search first to generate ranked recommendations.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {jobs?.map((j) => (
          <JobCard key={j.job.id} ranked={j} />
        ))}
      </div>
    </div>
  );
}
