"""Agent 6 — Resume Optimization Agent.

Rewrites bullets and summary to be ATS-friendly and tailored to the target job,
weaving in the *missing* keywords the candidate genuinely has context for.

Guardrail: the system prompt forbids inventing experience. We only rephrase or
surface existing content — never fabricate roles, employers, or metrics.
"""
from __future__ import annotations

from pydantic import ValidationError

from app.agents.base import llm_json, track
from app.agents.state import TalentTrailState
from app.agents.ats_agent import _resolve_target
from app.schemas import OptimizeResult

_SYSTEM = (
    "You are an expert resume writer specialising in ATS optimisation. "
    "Rewrite the candidate's resume content to target the given job WITHOUT "
    "inventing any experience, employer, metric, or skill the candidate does "
    "not already have. Use strong action verbs and quantify only where the "
    "original already implies numbers. Respond with ONLY JSON: "
    '{"optimized_bullets": [str], "improved_summary": str, "notes": [str]}.'
)


@track("resume_optimization")
def resume_optimization_node(state: TalentTrailState) -> dict:
    resume = state.get("resume_data") or {}
    job = _resolve_target(state)
    if not resume:
        return {"optimized_resume": {}}

    missing = state.get("missing_keywords") or {}
    description = (job.get("description") or "") if job else ""
    user = (
        f"JOB TITLE: {job.get('title') if job else 'N/A'}\n"
        f"JOB DESCRIPTION:\n{description[:3000]}\n\n"
        f"CANDIDATE SUMMARY: {resume.get('summary','')}\n"
        f"CANDIDATE SKILLS: {', '.join(map(str, resume.get('skills') or []))}\n"
        f"CANDIDATE PROJECTS: {resume.get('projects')}\n"
        f"MISSING KEYWORDS TO ADDRESS (only if candidate truly has them): {missing.get('missing')}\n"
    )

    summary = resume.get("summary")
    summary = summary if isinstance(summary, str) else ""
    fallback = {
        "optimized_bullets": [
            line.strip() for line in (resume.get("raw_text") or "").splitlines() if line.strip()
        ][:4],
        "improved_summary": summary,
        "notes": ["Resume tailoring is unavailable. Showing original resume text."],
    }
    result = llm_json(_SYSTEM, user, temperature=0.3, fallback=fallback)
    try:
        result = OptimizeResult.model_validate(result).model_dump()
    except ValidationError:
        result = fallback
    return {"optimized_resume": result}
