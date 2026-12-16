import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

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

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return loadingView;
  return user ? children : <Navigate to="/login" replace />;
}

function Shell({ children }) {
  return (
    <div className="flex h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="mx-auto max-w-7xl animate-fade-in-up">
            <Suspense fallback={loadingView}>{children}</Suspense>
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
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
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
  );
}
