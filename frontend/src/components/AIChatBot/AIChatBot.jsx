import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { X, Loader2 } from 'lucide-react';
import { appsService, hrService } from '../../services/api';

const QUICK_PROMPTS = [
  'Top React candidates?',
  'Best Python matches?',
  'Upcoming interviews?',
  'Hiring summary?',
];

/**
 * Custom crisp white speech-bubble outline icon matching the floating launcher design.
 */
const ChatBubbleLauncherIcon = ({ className = 'w-6 h-6 text-white' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M4 5.5C4 4.67 4.67 4 5.5 4h13c.83 0 1.5.67 1.5 1.5v10c0 .83-.67 1.5-1.5 1.5H9.2L5 20.5V17h-.5C3.67 17 4 16.33 4 15.5V5.5Z" />
  </svg>
);

const AIChatBot = ({ defaultQuery = 'Top React candidates?' }) => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [queryInput, setQueryInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const hasSeededRef = useRef(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const runAssistantQuery = useCallback(async (rawQuestion) => {
    const question = (rawQuestion || '').trim() || 'Top React candidates?';
    setMessages((prev) => [...prev, { sender: 'user', text: question }]);
    setLoading(true);

    try {
      const qLower = question.toLowerCase();
      const [appsRes, dashRes, interviewsRes] = await Promise.allSettled([
        appsService.getAll(),
        hrService.getDashboard(),
        hrService.getInterviews(),
      ]);

      const apps = appsRes.status === 'fulfilled' && Array.isArray(appsRes.value) ? appsRes.value : [];
      const dash = dashRes.status === 'fulfilled' ? dashRes.value : null;
      const interviews =
        interviewsRes.status === 'fulfilled' && Array.isArray(interviewsRes.value)
          ? interviewsRes.value
          : [];

      // 1. Interviews query
      if (qLower.includes('interview') || qLower.includes('schedule') || qLower.includes('meeting')) {
        if (interviews.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              sender: 'ai',
              summary: 'No shortlisted interviews scheduled yet.',
              items: [],
              actionPath: '/candidates',
            },
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              sender: 'ai',
              summary: `Found ${interviews.length} scheduled interview${interviews.length > 1 ? 's' : ''}:`,
              items: interviews.slice(0, 3).map((iv) => ({
                primary: iv.candidate_name || iv.name || 'Candidate',
                secondary: `${iv.role || 'Role'} • ${iv.date || 'Upcoming'}`,
                badge: iv.time || iv.status || 'Upcoming',
                scoreNum: 85,
              })),
              actionPath: '/interviews',
            },
          ]);
        }
        return;
      }

      // 2. Hiring summary / pipeline stats query
      if (
        qLower.includes('summary') ||
        qLower.includes('stat') ||
        qLower.includes('pipeline') ||
        qLower.includes('overview') ||
        qLower.includes('how many')
      ) {
        const stats = dash?.stats || {};
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            summary: 'Live hiring pipeline summary:',
            items: [
              { primary: 'Total Candidates', secondary: 'Active applicants', badge: stats.total_candidates || String(apps.length), scoreNum: 85 },
              { primary: 'Shortlisted', secondary: 'Selected for review', badge: stats.shortlisted || '0', scoreNum: 85 },
              { primary: 'Hired', secondary: 'Completed offers', badge: stats.hired || '0', scoreNum: 95 },
            ],
            actionPath: '/candidates',
          },
        ]);
        return;
      }

      // 3. Skill / Candidate ranking query (e.g., "Top React candidates?", "Best Python matches?")
      const stopWords = new Set([
        'top', 'best', 'good', 'find', 'show', 'list', 'give', 'me', 'the', 'for',
        'candidates', 'candidate', 'developers', 'developer', 'matches', 'match',
        'who', 'are', 'with', 'in', 'skills', 'skill', 'resume', 'resumes', 'score',
      ]);
      const keywords = qLower
        .replace(/[^a-z0-9.+#\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 1 && !stopWords.has(w));

      let filtered = apps;
      if (keywords.length > 0) {
        const matched = apps.filter((app) => {
          const skillsText = (app.skills || []).join(' ').toLowerCase();
          const roleText = (app.job_title || '').toLowerCase();
          const nameText = (app.candidate_name || '').toLowerCase();
          return keywords.some(
            (kw) => skillsText.includes(kw) || roleText.includes(kw) || nameText.includes(kw)
          );
        });
        if (matched.length > 0) {
          filtered = matched;
        }
      }

      const sorted = [...filtered].sort((a, b) => (b.ai_score || 0) - (a.ai_score || 0));

      if (sorted.length === 0) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            summary: 'No matching applicants found yet.',
            items: [],
            actionPath: '/jobopening',
          },
        ]);
      } else {
        const topList = sorted.slice(0, 3);
        setMessages((prev) => [
          ...prev,
          {
            sender: 'ai',
            summary: `Found ${sorted.length} applicant${sorted.length > 1 ? 's' : ''}, ranked by ATS score:`,
            items: topList.map((c) => {
              const score = Number(c.ai_score || 0);
              return {
                primary: c.candidate_name || 'Candidate',
                secondary: c.job_title || 'Applicant',
                badge: `${score}%`,
                scoreNum: score,
              };
            }),
            actionPath: '/candidates',
          },
        ]);
      }
    } catch (err) {
      console.error('AI Assistant error:', err);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          summary: 'Unable to load live data. Please check backend connection.',
          items: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpen = () => {
    setIsOpen(true);
    if (!hasSeededRef.current && defaultQuery) {
      hasSeededRef.current = true;
      runAssistantQuery(defaultQuery);
    }
  };

  const handleClose = () => setIsOpen(false);

  const lastUserQuestion =
    [...messages].reverse().find((m) => m.sender === 'user')?.text?.toLowerCase() || '';
  const visibleQuickPrompts = QUICK_PROMPTS.filter(
    (p) => p.toLowerCase() !== lastUserQuestion
  ).slice(0, 3);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!queryInput.trim() || loading) return;
    const q = queryInput.trim();
    setQueryInput('');
    runAssistantQuery(q);
  };

  return createPortal(
    <>
      {/* Floating Circular Launcher Button (Bottom-Right) */}
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open AI assistant"
          title="Open AI assistant"
          className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-[190] w-14 h-14 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white shadow-[0_12px_30px_-6px_rgba(79,70,229,0.55)] flex items-center justify-center transition-all hover:scale-105 active:scale-95"
        >
          <ChatBubbleLauncherIcon className="w-6 h-6 text-white" />
        </button>
      )}

      {/* Expanded AI Assistant Chat Widget */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[200] w-[calc(100vw-2rem)] sm:w-[385px] h-[540px] max-h-[84vh] bg-white rounded-2xl border border-slate-200/90 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.25)] flex flex-col overflow-hidden font-sans">
          {/* Indigo Top Header */}
          <div className="bg-[#4F46E5] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold leading-tight truncate">AI assistant</h3>
              <p className="text-xs text-indigo-100/90 font-medium truncate">
                Your hiring helper
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close AI assistant"
              className="p-1.5 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          {/* Chat Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-white custom-scrollbar">
            {messages.map((msg, idx) => (
              <div key={idx} className="space-y-3">
                {msg.sender === 'user' ? (
                  <div className="flex justify-end">
                    <div className="bg-[#4F46E5] text-white text-xs sm:text-[13px] font-medium px-4 py-2 rounded-2xl rounded-br-sm max-w-[85%] shadow-sm">
                      {msg.text}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs sm:text-[13px] font-medium text-[#334155] leading-snug">
                      {msg.summary}
                    </p>

                    {msg.items && msg.items.length > 0 && (
                      <div className="space-y-2">
                        {msg.items.map((item, i) => {
                          const isHigh = item.scoreNum >= 75;
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                if (msg.actionPath) {
                                  handleClose();
                                  navigate(msg.actionPath);
                                }
                              }}
                              className="w-full text-left flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-slate-100 transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-bold text-[#111827] truncate">
                                  {item.primary}
                                </p>
                                <p className="text-xs text-[#64748B] truncate mt-0.5">
                                  {item.secondary}
                                </p>
                              </div>
                              <span
                                className={`text-sm font-extrabold tabular-nums shrink-0 ${
                                  isHigh ? 'text-[#059669]' : 'text-[#4F46E5]'
                                }`}
                              >
                                {item.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
                <Loader2 size={14} className="animate-spin text-[#4F46E5]" />
                <span>Searching candidates...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestion Pills + Input Footer */}
          <div className="px-4 pb-4 pt-3 bg-white border-t border-slate-100 space-y-3 shrink-0">
            <div className="flex flex-wrap gap-2">
              {visibleQuickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={loading}
                  onClick={() => runAssistantQuery(prompt)}
                  className="text-xs font-medium px-3 py-1.5 rounded-full border border-indigo-200/90 bg-white text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Ask about candidates or skills"
                className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-[13px] text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
              />
              <button
                type="submit"
                disabled={loading || !queryInput.trim()}
                className="bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-[13px] font-bold px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50 shrink-0"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </>,
    document.body
  );
};

export default AIChatBot;
