import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthSplitShell from '../../components/AuthSplitShell';
import { authService } from '../../services/api';

/**
 * Shared Registration view supporting Candidate/HR selection and Email OTP verification.
 */
const RegisterView = ({ initialRole = 'candidate' }) => {
  const { register, handleSubmit } = useForm();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [pendingPayload, setPendingPayload] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setSelectedRole(initialRole);
    setErrorMsg('');
    setStep('form');
  }, [initialRole]);

  const isHR = selectedRole === 'hr';

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleRoleSwitch = (role) => {
    setSelectedRole(role);
    setErrorMsg('');
  };

  const handleRequestOtp = async (data) => {
    setErrorMsg('');
    if ((data.password || '').length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (data.password !== data.confirmPassword) {
      setErrorMsg('Passwords do not match!');
      return;
    }

    const cleanEmail = (data.email || '').trim().toLowerCase();
    const payload = {
      name: data.fullName,
      email: cleanEmail,
      password: data.password,
      role: selectedRole,
      ...(isHR ? { company: data.company } : {}),
    };

    setLoading(true);
    try {
      const otpRes = await authService.sendSignupOtp({
        name: data.fullName,
        email: cleanEmail,
      });
      setPendingPayload(payload);
      setOtpCode('');
      setStep('otp');
      setOtpInfo(
        otpRes.email_configured
          ? `We sent a 6-digit verification code to ${cleanEmail}.`
          : `OTP generated for ${cleanEmail}. Check backend/sent_emails/ or server console in local dev.`
      );
    } catch (error) {
      console.error(error);
      setErrorMsg(error?.message || error || 'Failed to send verification OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingPayload || loading) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const otpRes = await authService.sendSignupOtp({
        name: pendingPayload.name,
        email: pendingPayload.email,
      });
      setOtpInfo(
        otpRes.email_configured
          ? `New 6-digit verification code sent to ${pendingPayload.email}.`
          : `New OTP generated for ${pendingPayload.email}. Check backend/sent_emails/ or server console.`
      );
    } catch (error) {
      setErrorMsg(error?.message || error || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    if (!pendingPayload) return;
    setErrorMsg('');
    setLoading(true);

    try {
      await authService.register({
        ...pendingPayload,
        otp: otpCode.trim(),
      });

      if (pendingPayload.role === 'hr') {
        localStorage.setItem(
          'hr_user',
          JSON.stringify({
            email: pendingPayload.email,
            password: pendingPayload.password,
            fullName: pendingPayload.name,
            company: pendingPayload.company,
          })
        );
        showToast('HR Account created! Redirecting to login...', 'success');
        setTimeout(() => {
          navigate('/login-hr', {
            state: { message: 'HR Account Created successfully!', type: 'success' },
          });
        }, 1500);
      } else {
        localStorage.setItem(
          'candidate_user',
          JSON.stringify({
            email: pendingPayload.email,
            password: pendingPayload.password,
            fullName: pendingPayload.name,
          })
        );
        showToast('Candidate Account created! Redirecting to login...', 'success');
        setTimeout(() => {
          navigate('/login-candidate', {
            state: { message: 'Candidate Account Created successfully!', type: 'success' },
          });
        }, 1500);
      }
    } catch (error) {
      console.error(error);
      setErrorMsg(error?.message || error || 'Verification failed. Check your OTP!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      headline="One account, clear next steps"
      subtitle="Candidates find matching jobs. HR teams screen and shortlist."
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      {step === 'form' ? (
        <>
          <h2 className="text-[26px] sm:text-[28px] min-[2200px]:text-[34px] font-extrabold text-[#111827] tracking-tight mb-5">
            Create your account
          </h2>

          <form onSubmit={handleSubmit(handleRequestOtp)} className="space-y-4">
            {/* Role Radio Selector */}
            <div>
              <span className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-2">
                I am a
              </span>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'candidate', label: 'Candidate' },
                  { id: 'hr', label: 'HR' },
                ].map((option) => {
                  const active = selectedRole === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleRoleSwitch(option.id)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 min-[2200px]:py-3 rounded-lg border text-sm min-[2200px]:text-base font-medium transition-all ${
                        active
                          ? 'border-[#4F46E5] bg-indigo-50/40 text-[#111827]'
                          : 'border-slate-300 bg-white text-[#475569] hover:border-slate-400'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          active ? 'border-[#4F46E5]' : 'border-slate-300'
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />}
                      </span>
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-fullname"
                className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
              >
                Full name
              </label>
              <input
                id="reg-fullname"
                {...register('fullName')}
                placeholder="Your name"
                required
                className="w-full px-3.5 py-2.5 min-[2200px]:py-3 bg-white border border-slate-300 rounded-lg text-sm min-[2200px]:text-base text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
              />
            </div>

            {/* Company Name (only when HR is selected) */}
            {isHR && (
              <div>
                <label
                  htmlFor="reg-company"
                  className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
                >
                  Company name
                </label>
                <input
                  id="reg-company"
                  {...register('company')}
                  placeholder="Your company"
                  required
                  className="w-full px-3.5 py-2.5 min-[2200px]:py-3 bg-white border border-slate-300 rounded-lg text-sm min-[2200px]:text-base text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
                />
              </div>
            )}

            {/* Email */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
              >
                Email
              </label>
              <input
                id="reg-email"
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

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 8 characters"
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

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs sm:text-[13px] min-[2200px]:text-sm font-semibold text-[#334155] mb-1.5"
              >
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  {...register('confirmPassword')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Type it again"
                  required
                  className="w-full pl-3.5 pr-10 py-2.5 min-[2200px]:py-3 bg-white border border-slate-300 rounded-lg text-sm min-[2200px]:text-base text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
                />
                <button
                  type="button"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-center">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white py-3 min-[2200px]:py-3.5 rounded-lg text-sm min-[2200px]:text-base font-semibold shadow-sm shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50 mt-2"
            >
              {loading ? 'Sending verification OTP...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs sm:text-[13px] min-[2200px]:text-sm text-[#64748B]">
            Already have an account?{' '}
            <Link
              to={isHR ? '/login-hr' : '/login-candidate'}
              className="font-semibold text-[#4F46E5] hover:text-[#4338CA] transition-colors"
            >
              Log in
            </Link>
          </p>
        </>
      ) : (
        <>
          <h2 className="text-[26px] sm:text-[28px] font-extrabold text-[#111827] tracking-tight mb-2">
            Verify your email
          </h2>
          {otpInfo && (
            <p className="text-xs sm:text-[13px] text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2 mb-5">
              {otpInfo}
            </p>
          )}

          <form onSubmit={handleVerifyAndRegister} className="space-y-4">
            <div>
              <label
                htmlFor="signup-otp"
                className="block text-xs sm:text-[13px] font-semibold text-[#334155] mb-1.5"
              >
                6-digit verification code
              </label>
              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-mono tracking-widest text-[#111827] placeholder:text-slate-400 outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-center">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otpCode.length < 6}
              className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white py-3 rounded-lg text-sm font-semibold shadow-sm shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify & create account'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-xs font-semibold">
            <button
              type="button"
              disabled={loading}
              onClick={handleResendOtp}
              className="text-[#4F46E5] hover:text-[#4338CA] transition-colors"
            >
              Resend OTP
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep('form');
              }}
              className="text-[#64748B] hover:text-[#111827] transition-colors"
            >
              Change details
            </button>
          </div>
        </>
      )}
    </AuthSplitShell>
  );
};

export default RegisterView;
