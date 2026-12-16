import { useState } from "react";
import { Search } from "lucide-react";
import { api, requestError } from "../lib/api";
import JobCard from "../components/JobCard";

export default function JobSearch() {
  const [query, setQuery] = useState("Python Engineer");
  const [location, setLocation] = useState("");
  const [jobs, setJobs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [savedIds, setSavedIds] = useState([]);

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true);
    setError("");
    setSearched(false);
    setJobs([]);
    try {
      setJobs(await api.searchJobs(query.trim(), location.trim() || undefined));
      setSearched(true);
    } catch (err) {
      setError(requestError(err, "Couldn’t search for jobs. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const save = async (jobId) => {
    if (savingId !== null || savedIds.includes(jobId)) return;
    setSavingId(jobId);
    setError("");
    try {
      await api.createApplication(jobId, "saved");
      setSavedIds((ids) => [...ids, jobId]);
    } catch (err) {
      setError(requestError(err, "Couldn’t save the job. Please try again."));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="section-title">Job Search</h1>
      <form onSubmit={search} className="card flex flex-wrap gap-3">
        <div className="flex flex-1 items-center gap-2">
          <Search className="text-slate-400" size={18} />
          <input
            className="input"
            aria-label="Role or keywords"
            maxLength={200}
            placeholder="Role or keywords"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <input
          className="input max-w-xs"
          aria-label="Location (optional)"
          placeholder="Location (optional)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
        <button className="btn" disabled={busy || !query.trim()}>
          {busy ? "Searching…" : "Search"}
        </button>
      </form>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
      {searched && !jobs.length && <p role="status">No matching jobs. Try a different role or location.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {jobs.map((j) => (
          <JobCard key={j.job.id} ranked={j} onSave={save}
            saveDisabled={savingId !== null || savedIds.includes(j.job.id)}
            saveLabel={savedIds.includes(j.job.id) ? "Saved" : savingId === j.job.id ? "Saving…" : "Save"}
          />
        ))}
      </div>
    </div>
  );
}
