import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import { authService } from '../../services/api';

/**
 * Shared Login view used by both Candidate and HR login routes.
 */
const LoginView = ({ expectedRole }) => {
  const { register, handleSubmit } = useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [toast, setToast] = useState(null);

  const isHR = expectedRole === 'hr';

  useEffect(() => {
    if (location.state?.message) {
      setToast({
        message: location.state.message,
        type: location.state.type || 'success',
      });
      window.history.replaceState({}, document.title);
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [location]);

  const onSubmit = async (data) => {
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const cleanEmail = (data.email || '').trim().toLowerCase();
      const res = await authService.login({
        email: cleanEmail,
        password: data.password,
      });

      if (res.user.role !== expectedRole) {
        setErrorMsg(
          isHR
            ? 'This email is registered as Candidate. Please use Candidate login.'
            : 'This email is registered as HR. Please use HR login.'
        );
        setLoading(false);
        return;
      }

      localStorage.setItem('role', res.user.role);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      setErrorMsg(error?.message || error || 'Invalid Email or Password!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      headline={isHR ? 'Your hiring pipeline awaits' : 'Your next role is waiting'}
      subtitle={
        isHR
          ? 'Review scored resumes, shortlist top candidates and schedule interviews.'
          : 'See new matches and check where your applications stand.'
      }
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      <h2 className="text-[26px] sm:text-[28px] min-[2200px]:text-[34px] font-extrabold text-[#111827] tracking-tight mb-6">
        {isHR ? 'HR Log in' : 'Welcome back'}
      </h2>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
          >
            Email
          </label>
          <input
            id="login-email"
            {...register('email')}
            type="email"
            placeholder={isHR ? 'hr@company.com' : 'you@example.com'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck="false"
            required
            className="w-full px-3.5 py-2.5 min-[2200px]:py-3 bg-white border border-slate-300 rounded-lg text-sm min-[2200px]:text-base text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              required
              className="w-full pl-3.5 pr-10 py-2.5 min-[2200px]:py-3 bg-white border border-slate-300 rounded-lg text-sm min-[2200px]:text-base text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              setInfoMsg('Please contact your SmartHire administrator to reset your password.')
            }
            className="text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#4F46E5] hover:text-[#4338CA] transition-colors"
          >
            Forgot password?
          </button>
        </div>

        {infoMsg && (
          <p className="text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
            {infoMsg}
          </p>
        )}

        {errorMsg && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-center">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white py-3 min-[2200px]:py-3.5 rounded-lg text-sm min-[2200px]:text-base font-semibold shadow-sm shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50"
        >
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <div className="mt-6 text-center space-y-2">
        <p className="text-xs sm:text-[13px] min-[2200px]:text-sm text-[#64748B]">
          New to SmartHire?{' '}
          <Link
            to={isHR ? '/register-hr' : '/register-candidate'}
            className="font-semibold text-[#4F46E5] hover:text-[#4338CA] transition-colors"
          >
            Create an account
          </Link>
        </p>
        <p className="text-xs text-slate-400">
          {isHR ? (
            <Link to="/login-candidate" className="hover:text-slate-600 transition-colors">
              Looking for Candidate login?
            </Link>
          ) : (
            <Link to="/login-hr" className="hover:text-slate-600 transition-colors">
              Recruiter / HR login
            </Link>
          )}
        </p>
      </div>
    </AuthSplitShell>
  );
};

export default LoginView;
