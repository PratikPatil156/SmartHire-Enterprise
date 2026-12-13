import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X, ArrowLeft } from 'lucide-react';

/**
 * Shared split-screen layout for SmartHire login and registration pages.
 * Renders the midnight-navy brand panel on the left and the clean form area on the right,
 * adapting cleanly across mobile, tablet, laptop, and 2560px displays.
 */
const AuthSplitShell = ({
  headline,
  subtitle,
  children,
  toast,
  onCloseToast,
}) => {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-[#111827] font-sans antialiased selection:bg-[#4F46E5] selection:text-white">
      {/* Left Brand Panel (Desktop / Compact Top Banner on Mobile & Tablet) */}
      <aside className="bg-[#17123B] text-white lg:w-[45%] xl:w-[45%] min-[2200px]:w-[44%] flex flex-col justify-between px-6 sm:px-10 lg:px-14 xl:px-16 min-[2200px]:px-24 py-7 sm:py-9 lg:py-11 min-[2200px]:py-14 shrink-0">
        <div>
          <Link
            to="/"
            className="inline-block text-xl sm:text-[22px] min-[2200px]:text-[28px] font-extrabold tracking-tight text-white hover:opacity-90 transition-opacity"
          >
            SmartHire
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="my-7 sm:my-10 lg:my-0 max-w-md min-[2200px]:max-w-xl"
        >
          <h1 className="text-2xl sm:text-3xl lg:text-[38px] xl:text-[42px] min-[2200px]:text-[52px] font-extrabold leading-[1.15] tracking-tight text-white">
            {headline}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-[15px] min-[2200px]:text-lg text-slate-300/85 leading-relaxed">
            {subtitle}
          </p>
        </motion.div>

        <div className="hidden lg:block text-xs sm:text-[13px] min-[2200px]:text-base text-slate-400/90 font-medium">
          AI-powered hiring platform
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex-1 flex items-center justify-center bg-white px-5 sm:px-10 lg:px-14 py-10 sm:py-14 lg:py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-[400px] min-[2200px]:max-w-[480px]"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#64748B] hover:text-[#4F46E5] transition-colors mb-5 group"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to home</span>
          </Link>
          {children}
        </motion.div>
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-50 flex items-center gap-3 bg-white text-[#111827] px-5 py-3.5 rounded-xl shadow-[0_12px_36px_-8px_rgba(15,23,42,0.2)] border border-slate-200 max-w-[90vw]">
          <div
            className={`p-1.5 rounded-lg shrink-0 ${
              toast.type === 'success'
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-50 text-rose-600'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
          </div>
          <p className="text-sm font-semibold text-slate-800">{toast.message}</p>
          {onCloseToast && (
            <button
              type="button"
              onClick={onCloseToast}
              className="text-slate-400 hover:text-slate-700 transition-colors ml-2 p-1 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AuthSplitShell;
