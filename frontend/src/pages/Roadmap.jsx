import { useState } from "react";
import { api, requestError } from "../lib/api";
import { Map } from "lucide-react";

function Section({ title, items = [] }) {
  return (
    <div className="card">
      <h3 className="mb-2 font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <ul className="list-inside list-disc space-y-1 text-sm text-slate-600 dark:text-slate-300">
        {(Array.isArray(items) ? items.filter((item) => typeof item === "string") : []).map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

export default function Roadmap() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      setData(await api.roadmap());
    } catch (err) {
      setError(requestError(err, "Couldn’t generate a career roadmap. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="section-title">Career Roadmap</h1>
        <button className="btn" onClick={generate} disabled={busy}>
          <Map size={16} /> {busy ? "Generating…" : "Generate"}
        </button>
      </div>

      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}

      {data && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Section title="Target Roles" items={data.target_roles} />
            <Section title="Skills to Learn" items={data.skills_to_learn} />
            <Section title="Projects to Build" items={data.projects_to_build} />
            <Section title="Certifications" items={data.certifications} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {Object.entries(data.roadmap ?? {}).map(([phase, items]) => (
              <Section
                key={phase}
                title={phase.replace("_", " ").toUpperCase()}
                items={items}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
