

import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';
import LandingPage from './pages/LandingPage/LandingPage';

// --- AUTH PAGES (Lazy Loaded) ---
const LoginCandidate = lazy(() => import('./pages/Auth/LoginCandidate'));
const LoginHR = lazy(() => import('./pages/Auth/LoginHR'));
const RegisterCandidate = lazy(() => import('./pages/Auth/RegisterCandidate'));
const RegisterHR = lazy(() => import('./pages/Auth/RegisterHR'));

// --- SHARED & SWITCHABLE PAGES (Lazy Loaded for Fast Mobile Initial Load) ---
const CandidateResumeAnalysis = lazy(() => import('./pages/CandidateResumeAnalysis/CandidateResumeAnalysis'));
const HRResumeAnalysis = lazy(() => import('./pages/HRResumeAnalysis/HRResumeAnalysis'));
const JobOpening = lazy(() => import('./pages/JobOpening/JobOpening'));
const Candidates = lazy(() => import('./pages/Candidates/Candidates'));
const CandidatePortal = lazy(() => import('./pages/CandidatePortal/CandidatePortal'));
const AdminPanel = lazy(() => import('./pages/AdminPanel/AdminPanel'));
const HRInterviews = lazy(() => import('./pages/HRInterviews/HRInterviews'));
const JobRecommendations = lazy(() => import('./pages/JobRecommendations/JobRecommendations'));
const HRJobRecommendations = lazy(() => import('./pages/JobRecommendations/HRJobRecommendations'));
const HRProfile = lazy(() => import('./pages/Profile/HRProfile'));
const StudentProfile = lazy(() => import('./pages/Profile/StudentProfile'));
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const SkillsAndTags = lazy(() => import('./pages/SkillsAndTags/SkillsAndTags'));
const ActivityLog = lazy(() => import('./pages/ActivityLog/ActivityLog'));
const MyApplications = lazy(() => import('./pages/MyApplications/MyApplications'));
const SavedJobs = lazy(() => import('./pages/SavedJobs/SavedJobs'));

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh] w-full">
    <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent"></div>
  </div>
);

// Auto-recovers once if a lazy chunk fails due to a fresh deployment; otherwise shows reload prompt.
class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    const msg = error?.message || '';
    const isChunkErr =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      error?.name === 'ChunkLoadError';

    if (isChunkErr && !sessionStorage.getItem('chunk_reload_attempted')) {
      sessionStorage.setItem('chunk_reload_attempted', '1');
      window.location.reload();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
          <p className="text-slate-700 font-bold text-sm mb-3">Page failed to load. Please tap Reload.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- ROLE SWITCHER COMPONENTS ---
const DashboardSwitcher = () => {
  const role = localStorage.getItem('role');
  return role === 'hr' ? <Dashboard /> : <CandidatePortal />;
};

const InterviewSwitcher = () => {
  const role = localStorage.getItem('role');
  return role === 'hr' ? <HRInterviews /> : <Navigate to="/dashboard" replace />;
};

const JobRecSwitcher = () => {
  const role = localStorage.getItem('role');
  return role === 'hr' ? <HRJobRecommendations /> : <JobRecommendations />;
};

const ProfileSwitcher = () => {
  const role = localStorage.getItem('role');
  return role === 'hr' ? <HRProfile /> : <StudentProfile />;
};

const ResumeAnalysisSwitcher = () => {
  const role = localStorage.getItem('role');
  return role === 'hr' ? <HRResumeAnalysis /> : <CandidateResumeAnalysis />;
};


function App() {
  return (
    <Router>
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoader />}>
        <Routes>
       
        <Route path="/" element={<LandingPage />} />
        
        
        <Route element={<AuthLayout />}>
          <Route path="/login-candidate" element={<LoginCandidate />} />
          <Route path="/register-candidate" element={<RegisterCandidate />} />
          <Route path="/login-hr" element={<LoginHR />} />
          <Route path="/register-hr" element={<RegisterHR />} />
        </Route>

        
        <Route element={<MainLayout />}>
          
          <Route path="/dashboard" element={<DashboardSwitcher />} /> 
          <Route path="/interviews" element={<InterviewSwitcher />} /> 
          <Route path="/job-recommendations" element={<JobRecSwitcher />} />
          <Route path="/profile" element={<ProfileSwitcher />} />
          <Route path="/resume-analysis" element={<ResumeAnalysisSwitcher />} />
          
          {/* --- CANDIDATE ONLY --- */}
          <Route path="/applications" element={<MyApplications />} />
          <Route path="/saved-jobs" element={<SavedJobs />} />

          {/* --- HR ONLY --- */}
          <Route path="/skills-tags" element={<SkillsAndTags />} />
          <Route path="/activity-log" element={<ActivityLog />} />
          <Route path="/jobopening" element={<JobOpening />} />
          <Route path="/candidates" element={<Candidates />} />
          <Route path="/admin-panel" element={<AdminPanel />} />
        </Route>

        {/* 404 Handle */}
        <Route path="*" element={
          <div className="h-screen flex items-center justify-center bg-[#0f172a] text-white">
            <div className="text-center">
              <h1 className="text-6xl font-bold text-blue-500 mb-4">404</h1>
              <p className="text-slate-400 mb-6">Oops! Page not found!</p>
              <button 
                onClick={() => window.location.href='/'} 
                className="bg-blue-600 px-6 py-2 rounded-xl font-bold hover:bg-blue-700 transition-all"
              >
                Go to Home
              </button>
            </div>
          </div>
        } />
        </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </Router>
  );
}

export default App;