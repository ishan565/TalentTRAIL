import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Sidebar, { MobileNavigation } from "./components/Sidebar";
import RouteErrorBoundary from "./components/RouteErrorBoundary";

import Login from "./pages/Login";

const Landing = lazy(() => import("./pages/Landing"));
const Copilot = lazy(() => import("./pages/Copilot"));
const AutoCopilot = lazy(() => import("./pages/AutoCopilot"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const ResumeUpload = lazy(() => import("./pages/ResumeUpload"));
const JobSearch = lazy(() => import("./pages/JobSearch"));
const Recommendations = lazy(() => import("./pages/Recommendations"));
const ATSAnalysis = lazy(() => import("./pages/ATSAnalysis"));
const KeywordGap = lazy(() => import("./pages/KeywordGap"));
const CoverLetter = lazy(() => import("./pages/CoverLetter"));
const Tracker = lazy(() => import("./pages/Tracker"));
const Roadmap = lazy(() => import("./pages/Roadmap"));

const loadingView = <div role="status" className="p-8 text-slate-400">Loading…</div>;

function SessionStatus({ children }) {
  const { loading, sessionError, retrySession, logout } = useAuth();
  if (loading) return loadingView;
  if (sessionError) {
    return (
      <section className="card mx-auto my-6 max-w-lg space-y-3" role="alert">
        <h1 className="section-title">Couldn’t reconnect to TalentTrail</h1>
        <button className="btn" onClick={retrySession}>Try again</button>
        <button className="btn-ghost" onClick={logout}>Sign out</button>
      </section>
    );
  }
  return children;
}

function Protected({ children }) {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  return (
    <SessionStatus>
      {user ? children : <Navigate to="/login" state={{ next: pathname + search + hash }} replace />}
    </SessionStatus>
  );
}

function Shell({ children }) {
  const { pathname } = useLocation();
  return (
    <div className="flex h-dvh flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <MobileNavigation />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl animate-fade-in-up">
            <RouteErrorBoundary key={pathname} home={pathname === "/"}>
              <Suspense fallback={loadingView}>{children}</Suspense>
            </RouteErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}

const protectedRoutes = [
  ["/", <Copilot />],
  ["/auto", <AutoCopilot />],
  ["/dashboard", <Dashboard />],
  ["/resume", <ResumeUpload />],
  ["/jobs", <JobSearch />],
  ["/recommendations", <Recommendations />],
  ["/ats", <ATSAnalysis />],
  ["/keywords", <KeywordGap />],
  ["/cover-letter", <CoverLetter />],
  ["/tracker", <Tracker />],
  ["/roadmap", <Roadmap />],
];

export default function App() {
  const { user } = useAuth();
  const location = useLocation();
  const next = location.state?.next ?? new URLSearchParams(location.search).get("next") ?? "/";
  const nextPath = typeof next === "string" ? next.split(/[?#]/, 1)[0] : "";
  const destination = protectedRoutes.some(([path]) => path === nextPath) ? next : "/";
  return (
    <RouteErrorBoundary key={location.pathname}>
      <Routes>
        <Route
          path="/login"
          element={<SessionStatus>{user ? <Navigate to={destination} replace /> : <Login />}</SessionStatus>}
        />
        <Route
          path="/welcome"
          element={
            <Suspense fallback={loadingView}>
              <Landing />
            </Suspense>
          }
        />
        {protectedRoutes.map(([path, el]) => (
          <Route
            key={path}
            path={path}
            element={
              <Protected>
                <Shell>{el}</Shell>
              </Protected>
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </RouteErrorBoundary>
  );
}
