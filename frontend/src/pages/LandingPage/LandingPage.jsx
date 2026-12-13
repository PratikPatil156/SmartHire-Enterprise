import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Check } from 'lucide-react';

const SAMPLE_MATCHES = [
  {
    role: 'React Developer',
    location: 'Pune or remote',
    score: 95,
    skills: ['React', 'JavaScript', 'HTML'],
  },
  {
    role: 'Full Stack Developer',
    location: 'Bengaluru or hybrid',
    score: 91,
    skills: ['FastAPI', 'React', 'MySQL'],
  },
  {
    role: 'ML Engineer',
    location: 'Pune or remote',
    score: 88,
    skills: ['Python', 'PyTorch', 'Scikit-learn'],
  },
];

const CANDIDATE_STEPS = [
  {
    step: '1. Upload your resume',
    desc: 'Add your PDF and SmartHire picks out your skills.',
  },
  {
    step: '2. Check your AI score',
    desc: 'See how strong your resume is before you apply.',
  },
  {
    step: '3. Apply and track',
    desc: 'Save jobs, apply and follow every application in one place.',
  },
];

const HR_HIGHLIGHTS = [
  {
    title: 'Post job openings',
    desc: 'Add roles with the skills you need.',
  },
  {
    title: 'Screen and shortlist',
    desc: 'Review analyzed resumes and pick the right candidates.',
  },
  {
    title: 'Schedule interviews',
    desc: 'Keep every interview in one place.',
  },
  {
    title: 'Track analytics',
    desc: 'Follow uploads, shortlists and in-demand skills.',
  },
];

const PIPELINE_STAGES = [
  { label: 'Screened resumes', count: 40, widthClass: 'w-full', isSuccess: false },
  { label: 'Shortlisted', count: 12, widthClass: 'w-[92%] sm:w-[88%]', isSuccess: false },
  { label: 'Interviews', count: 6, widthClass: 'w-[84%] sm:w-[76%]', isSuccess: false },
  { label: 'Hired', count: 2, widthClass: 'w-[76%] sm:w-[64%]', isSuccess: true },
];

const LandingPage = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [matchIndex, setMatchIndex] = useState(0);

  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const userRole = localStorage.getItem('role');
  const activeMatch = SAMPLE_MATCHES[matchIndex];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const candidateDestination =
    isLoggedIn && userRole === 'candidate' ? '/dashboard' : '/register-candidate';
  const hrDestination =
    isLoggedIn && userRole === 'hr' ? '/dashboard' : '/login-hr';

  return (
    <div className="min-h-screen bg-white text-[#111827] font-sans antialiased selection:bg-[#4F46E5] selection:text-white overflow-x-clip">
      {/* --- NAVBAR --- */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 bg-white/95 backdrop-blur-md ${
          isScrolled ? 'border-b border-slate-200/80 shadow-sm' : 'border-b border-slate-100'
        }`}
      >
        <div className="max-w-[1280px] 2xl:max-w-[1440px] min-[2200px]:max-w-[1840px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 h-16 sm:h-[78px] 2xl:h-[86px] min-[2200px]:h-[98px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[22px] sm:text-2xl min-[2200px]:text-[28px] font-extrabold tracking-tight text-[#111827] hover:opacity-85 transition-opacity shrink-0"
          >
            SmartHire
          </button>

          {/* Desktop & Tablet Navigation */}
          <nav className="hidden md:flex items-center">
            <div className="flex items-center gap-6 lg:gap-10 min-[2200px]:gap-14 mr-7 lg:mr-10 min-[2200px]:mr-14">
              <a
                href="#candidates"
                className="text-[15px] 2xl:text-base min-[2200px]:text-lg font-medium text-[#475569] hover:text-[#111827] transition-colors whitespace-nowrap"
              >
                For candidates
              </a>
              <a
                href="#hr-portal"
                className="text-[15px] 2xl:text-base min-[2200px]:text-lg font-medium text-[#475569] hover:text-[#111827] transition-colors whitespace-nowrap"
              >
                For HR
              </a>
            </div>

            {isLoggedIn ? (
              <Link
                to="/dashboard"
                className="bg-[#4F46E5] hover:bg-[#4338CA] text-white px-5 py-2.5 min-[2200px]:px-7 min-[2200px]:py-3 rounded-lg text-[15px] 2xl:text-base min-[2200px]:text-lg font-semibold shadow-sm transition-all active:scale-[0.98] whitespace-nowrap"
              >
                Go to Dashboard
              </Link>
            ) : (
              <div className="flex items-center gap-4 lg:gap-6 min-[2200px]:gap-8">
                <Link
                  to="/login-candidate"
                  className="text-[15px] 2xl:text-base min-[2200px]:text-lg font-semibold text-[#334155] hover:text-[#111827] px-2 py-1.5 transition-colors whitespace-nowrap"
                >
                  Log in
                </Link>
                <Link
                  to="/register-candidate"
                  className="bg-[#4F46E5] hover:bg-[#4338CA] text-white px-5 py-2.5 min-[2200px]:px-7 min-[2200px]:py-3 rounded-lg text-[15px] 2xl:text-base min-[2200px]:text-lg font-semibold shadow-sm shadow-indigo-500/20 transition-all active:scale-[0.98] whitespace-nowrap"
                >
                  Sign up free
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 -mr-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-100 bg-white px-5 py-5 space-y-1.5 overflow-hidden shadow-lg"
            >
              <a
                href="#candidates"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3 px-3 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50 hover:text-[#111827] transition-colors"
              >
                For candidates
              </a>
              <a
                href="#hr-portal"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3 px-3 rounded-lg text-base font-medium text-slate-700 hover:bg-slate-50 hover:text-[#111827] transition-colors"
              >
                For HR
              </a>
              {isLoggedIn ? (
                <div className="pt-3 border-t border-slate-100">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center bg-[#4F46E5] hover:bg-[#4338CA] text-white py-3 rounded-lg text-base font-semibold"
                  >
                    Go to Dashboard
                  </Link>
                </div>
              ) : (
                <div className="pt-3 mt-2 flex flex-col gap-3 border-t border-slate-100">
                  <Link
                    to="/login-candidate"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center py-3 rounded-lg border border-slate-200 text-base font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register-candidate"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center bg-[#4F46E5] hover:bg-[#4338CA] text-white py-3 rounded-lg text-base font-semibold shadow-sm"
                  >
                    Sign up free
                  </Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* --- HERO SECTION --- */}
      <section className="bg-gradient-to-b from-[#F4F6FF] via-[#F1F4FE] to-[#EEF1FC] border-b border-indigo-100/60">
        <div className="max-w-[1280px] 2xl:max-w-[1440px] min-[2200px]:max-w-[1840px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 py-12 sm:py-16 lg:py-28 min-[2200px]:py-36 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 text-left"
          >
            <h1 className="text-[32px] sm:text-[44px] lg:text-[54px] 2xl:text-[60px] min-[2200px]:text-[72px] font-extrabold text-[#111827] leading-[1.12] tracking-[-0.025em]">
              Find the jobs that
              <br />
              match your resume
            </h1>

            <p className="mt-4 sm:mt-5 min-[2200px]:mt-7 text-base sm:text-[17px] 2xl:text-lg min-[2200px]:text-xl text-[#64748B] leading-relaxed max-w-[460px] min-[2200px]:max-w-[580px]">
              Upload your resume once. SmartHire reads your skills, scores your resume and shows roles that fit you.
            </p>

            <div className="mt-7 sm:mt-8 min-[2200px]:mt-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 min-[2200px]:gap-5">
              <Link
                to={candidateDestination}
                className="bg-[#4F46E5] hover:bg-[#4338CA] text-white px-6 py-3.5 sm:py-3 min-[2200px]:px-8 min-[2200px]:py-4 rounded-lg text-[15px] sm:text-sm min-[2200px]:text-base font-semibold text-center shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
              >
                Upload my resume
              </Link>
              <Link
                to={hrDestination}
                className="bg-white hover:bg-slate-50 text-[#1E293B] border border-slate-200/90 px-6 py-3.5 sm:py-3 min-[2200px]:px-8 min-[2200px]:py-4 rounded-lg text-[15px] sm:text-sm min-[2200px]:text-base font-semibold text-center shadow-sm transition-all active:scale-[0.98]"
              >
                I&apos;m an HR
              </Link>
            </div>
          </motion.div>

          {/* Right Example Match Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="bg-white rounded-2xl p-5 sm:p-7 min-[2200px]:p-9 shadow-[0_20px_50px_-14px_rgba(30,41,59,0.12)] border border-slate-100 w-full max-w-[460px] 2xl:max-w-[520px] min-[2200px]:max-w-[620px] mx-auto lg:ml-auto">
              <div className="flex items-center justify-between mb-3 min-[2200px]:mb-4">
                <span className="text-xs min-[2200px]:text-sm font-medium text-slate-400">
                  Example match
                </span>
                {/* Subtle interactive dots to preview different roles */}
                <div className="flex items-center gap-1.5" aria-label="Switch sample role">
                  {SAMPLE_MATCHES.map((sample, idx) => (
                    <button
                      key={sample.role}
                      type="button"
                      onClick={() => setMatchIndex(idx)}
                      title={sample.role}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === matchIndex
                          ? 'w-4 bg-[#4F46E5]'
                          : 'w-1.5 bg-slate-200 hover:bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeMatch.role}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-start justify-between gap-3 sm:gap-4">
                    <div>
                      <h2 className="text-base sm:text-lg min-[2200px]:text-2xl font-bold text-[#111827] leading-snug">
                        {activeMatch.role}
                      </h2>
                      <p className="text-xs min-[2200px]:text-sm text-[#64748B] mt-0.5">
                        {activeMatch.location}
                      </p>
                    </div>
                    <span className="text-2xl sm:text-3xl min-[2200px]:text-4xl font-extrabold text-[#059669] tracking-tight tabular-nums">
                      {activeMatch.score}%
                    </span>
                  </div>

                  {/* Match Progress Bar */}
                  <div className="mt-4 min-[2200px]:mt-5 h-2 min-[2200px]:h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${activeMatch.score}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full bg-[#059669] rounded-full"
                    />
                  </div>

                  {/* Matched Skill Pills */}
                  <div className="mt-5 min-[2200px]:mt-6 flex flex-wrap gap-2 min-[2200px]:gap-2.5">
                    {activeMatch.skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-3 py-1 min-[2200px]:px-4 min-[2200px]:py-1.5 rounded-md bg-[#ECFDF5] text-[#065F46] text-xs min-[2200px]:text-sm font-medium border border-[#D1FAE5]/70"
                      >
                        {skill}
                        <Check size={12} strokeWidth={2.5} className="text-[#059669]" />
                      </span>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* --- CANDIDATE STEPS SECTION --- */}
      <section id="candidates" className="bg-white py-14 sm:py-20 lg:py-24 min-[2200px]:py-32 scroll-mt-16 sm:scroll-mt-[78px] 2xl:scroll-mt-[86px] min-[2200px]:scroll-mt-[98px]">
        <div className="max-w-[1280px] 2xl:max-w-[1440px] min-[2200px]:max-w-[1840px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16">
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="text-2xl sm:text-[28px] 2xl:text-[32px] min-[2200px]:text-[40px] font-extrabold text-[#111827] tracking-tight mb-9 sm:mb-12 min-[2200px]:mb-16"
          >
            From resume to application
          </motion.h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 min-[2200px]:gap-16">
            {CANDIDATE_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="group"
              >
                <h3 className="text-base min-[2200px]:text-xl font-bold text-[#111827] mb-2 min-[2200px]:mb-3 group-hover:text-[#4F46E5] transition-colors">
                  {item.step}
                </h3>
                <p className="text-sm min-[2200px]:text-base text-[#64748B] leading-relaxed md:max-w-xs min-[2200px]:max-w-sm">
                  {item.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* --- HR PORTAL SECTION --- */}
      <section id="hr-portal" className="bg-[#17123B] text-white py-14 sm:py-20 lg:py-28 min-[2200px]:py-36 scroll-mt-16 sm:scroll-mt-[78px] 2xl:scroll-mt-[86px] min-[2200px]:scroll-mt-[98px]">
        <div className="max-w-[1280px] 2xl:max-w-[1440px] min-[2200px]:max-w-[1840px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left HR Features */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <h2 className="text-2xl sm:text-3xl lg:text-[34px] 2xl:text-[38px] min-[2200px]:text-[44px] font-extrabold text-white tracking-tight mb-7 sm:mb-9 min-[2200px]:mb-11">
              HR portal: from resume to hire
            </h2>

            <div className="space-y-5 sm:space-y-6 min-[2200px]:space-y-7">
              {HR_HIGHLIGHTS.map((item) => (
                <div key={item.title}>
                  <h3 className="text-[15px] min-[2200px]:text-lg font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm min-[2200px]:text-base text-slate-300/85 mt-0.5 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 sm:mt-10 min-[2200px]:mt-12">
              <Link
                to="/register-hr"
                className="block sm:inline-block w-full sm:w-auto text-center bg-white hover:bg-slate-100 text-[#111827] px-6 py-3.5 sm:py-3 min-[2200px]:px-8 min-[2200px]:py-4 rounded-lg text-[15px] sm:text-sm min-[2200px]:text-base font-semibold shadow-lg transition-all active:scale-[0.98]"
              >
                Create HR account
              </Link>
            </div>
          </motion.div>

          {/* Right Example Hiring Pipeline Card */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="bg-white rounded-2xl p-5 sm:p-7 min-[2200px]:p-9 shadow-2xl max-w-[460px] 2xl:max-w-[520px] min-[2200px]:max-w-[620px] mx-auto lg:ml-auto w-full">
              <h3 className="text-base min-[2200px]:text-xl font-bold text-[#111827] mb-5 min-[2200px]:mb-6">
                Example hiring pipeline
              </h3>

              <div className="space-y-3 min-[2200px]:space-y-4 flex flex-col items-center">
                {PIPELINE_STAGES.map((stage, idx) => (
                  <motion.div
                    key={stage.label}
                    initial={{ opacity: 0, scaleX: 0.92 }}
                    whileInView={{ opacity: 1, scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: idx * 0.08 }}
                    className={`${stage.widthClass} flex items-center justify-between px-4 py-3 min-[2200px]:px-5 min-[2200px]:py-4 rounded-xl text-sm min-[2200px]:text-base transition-transform hover:scale-[1.015] ${
                      stage.isSuccess
                        ? 'bg-[#ECFDF5] text-[#065F46]'
                        : 'bg-[#F3F5FB] text-[#334155]'
                    }`}
                  >
                    <span className="font-medium whitespace-nowrap">{stage.label}</span>
                    <span
                      className={`font-bold tabular-nums ml-2 ${
                        stage.isSuccess ? 'text-[#065F46]' : 'text-[#111827]'
                      }`}
                    >
                      {stage.count}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* --- CLEAN MINIMAL FOOTER --- */}
      <footer className="bg-[#120E30] border-t border-white/10 py-8 min-[2200px]:py-10 text-slate-400">
        <div className="max-w-[1280px] 2xl:max-w-[1440px] min-[2200px]:max-w-[1840px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 flex flex-col md:flex-row items-center justify-between gap-4 text-xs min-[2200px]:text-sm text-center md:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3">
            <span className="font-bold text-white text-sm">SmartHire</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span>AI Resume Analyzer &amp; Job Recommendation System</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 font-medium">
            <Link to="/login-candidate" className="hover:text-white transition-colors">
              Candidate Login
            </Link>
            <Link to="/login-hr" className="hover:text-white transition-colors">
              HR Login
            </Link>
            <Link to="/register-candidate" className="hover:text-white transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
