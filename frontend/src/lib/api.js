// Typed API client. Centralises the axios instance, JWT injection, and all
// backend calls so components never construct URLs or handle tokens directly.
import axios from "axios";

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const TOKEN_KEY = "talenttrail_token";
const AUTH_TIMEOUT_MS = 60000;
const AI_TIMEOUT_MS = 180000;

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export function requestError(error, fallback) {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const message = detail.find((item) => typeof item?.msg === "string")?.msg;
    if (message) return message;
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "TalentTrail took too long to respond. Please try again.";
  }
  return fallback;
}

const http = axios.create({ baseURL: BASE_URL, timeout: 75000 });

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (r) => r,
  (error) => {
    const token = getToken();
    const usedToken = error.config?.headers?.Authorization;
    if (
      error.response?.status === 401 && token && usedToken === `Bearer ${token}` &&
      !error.config?.url?.startsWith("/auth/")
    ) {
      clearToken();
      if (location.pathname !== "/login") {
        const next = encodeURIComponent(location.pathname + location.search + location.hash);
        location.replace(`/login?next=${next}`);
      }
    }
    return Promise.reject(error);
  }
);

export const api = {
  // auth
  async login(email, password) {
    const form = new URLSearchParams({ username: email, password });
    const { data } = await http.post("/auth/login", form, { timeout: AUTH_TIMEOUT_MS });
    setToken(data.access_token);
    return data;
  },
  async register(email, password, full_name) {
    return (
      await http.post("/auth/register", { email, password, full_name }, { timeout: AUTH_TIMEOUT_MS })
    ).data;
  },
  async me() {
    return (await http.get("/auth/me", { timeout: AUTH_TIMEOUT_MS })).data;
  },

  // resume
  async uploadResume(file) {
    const fd = new FormData();
    fd.append("file", file);
    return (await http.post("/resume/upload", fd)).data;
  },
  async analyzeResume(id) {
    return (await http.post(`/resume/${id}/analyze`, null, { timeout: AI_TIMEOUT_MS })).data;
  },
  async activeResume() {
    return (await http.get("/resume/active")).data;
  },

  // jobs
  async searchJobs(query, location, internships = false) {
    return (
      await http.get("/jobs/search", {
        params: { query, location, internships },
      })
    ).data.results.filter((ranked) => ranked?.job);
  },
  async recommendations() {
    const { data } = await http.get("/jobs/recommendations");
    const seen = new Set();
    return data.results.filter((ranked) => {
      if (!ranked?.job || seen.has(ranked.job.id)) return false;
      seen.add(ranked.job.id);
      return true;
    });
  },
  async allJobs(limit = 50) {
    return (await http.get("/jobs/all", { params: { limit } })).data.results;
  },

  // full autonomous pipeline (all 9 agents end-to-end)
  async runPipeline(query, location) {
    return (
      await http.post("/pipeline/run", null, {
        params: { query, location: location || undefined },
        timeout: AI_TIMEOUT_MS,
      })
    ).data;
  },

  // analysis
  async atsScore(resume_id, job_id) {
    return (await http.post("/ats/score", { resume_id, job_id })).data;
  },
  async keywords(resume_id, job_id) {
    return (await http.post("/keywords/analyze", { resume_id, job_id })).data;
  },
  async optimize(resume_id, job_id) {
    return (await http.post("/resume/optimize", { resume_id, job_id }, { timeout: AI_TIMEOUT_MS })).data;
  },
  async coverLetter(resume_id, job_id, company_type) {
    return (
      await http.post("/cover-letter/generate", { resume_id, job_id, company_type }, { timeout: AI_TIMEOUT_MS })
    ).data;
  },

  // applications
  async applications() {
    return (await http.get("/applications")).data;
  },
  async createApplication(job_id, status = "saved") {
    return (await http.post("/applications", { job_id, status })).data;
  },
  async createManualApplication(payload) {
    return (await http.post("/applications/manual", payload)).data;
  },
  async updateApplication(id, status) {
    return (await http.patch(`/applications/${id}`, { status })).data;
  },

  // insights
  async analytics() {
    return (await http.get("/analytics")).data;
  },
  async roadmap() {
    return (await http.get("/career-roadmap", { timeout: AI_TIMEOUT_MS })).data;
  },
};

export default http;
