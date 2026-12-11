import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { confirmPasswordReset } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { LivingOrb, type OrbState } from '../components/LivingOrb';
import { ZyqoraLogo } from '../components/ZyqoraLogo';
import { evaluatePasswordStrength } from '../lib/zyqoraLogic';

function AuthSplitLayout({
  title,
  subtitle,
  orbState,
  children,
}: {
  title: string;
  subtitle: string;
  orbState: OrbState;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#03030A] text-white grid grid-cols-1 lg:grid-cols-12 relative z-10">
      {/* Left Cosmic Brand Column */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 border-r border-white/10 bg-[#080817]/60 relative overflow-hidden">
        <Link to="/" className="inline-block w-fit">
          <ZyqoraLogo size={34} />
        </Link>

        <div className="flex flex-col items-center text-center space-y-6 my-auto">
          <LivingOrb state={orbState} size={300} interactive />
          <div className="space-y-2 max-w-sm">
            <p className="font-mono text-xs tracking-[0.22em] text-[#00D9FF] uppercase">
              Beyond Imagination
            </p>
            <h2 className="font-display text-2xl font-semibold text-white">
              Intelligence Without Limits.
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Access real-time streaming chat, 8 specialized creation studios, and document intelligence inside one unified workspace.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#A1A1AA]">© {new Date().getFullYear()} ZYQORA AI</p>
      </div>

      {/* Right Glass Form Column */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-4">
            <Link to="/">
              <ZyqoraLogo size={30} />
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">{title}</h1>
            <p className="text-sm text-[#A1A1AA]">{subtitle}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#080817]/85 backdrop-blur-xl p-7 sm:p-8 zyqora-gradient-border">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled in this Firebase project yet. Please use Google Sign-In below, or enable Email/Password under Firebase Console > Authentication > Sign-in method.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email address or password.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in window was closed before completing.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  return raw;
}

export function LoginPage() {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orbState, setOrbState] = useState<OrbState>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      setOrbState('error');
      return;
    }
    setBusy(true);
    setError('');
    setOrbState('thinking');
    try {
      await signInWithEmail(email.trim(), password, rememberMe);
      setOrbState('success');
      navigate('/dashboard');
    } catch (err) {
      setOrbState('error');
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    setOrbState('thinking');
    try {
      await signInWithGoogle();
      setOrbState('success');
      navigate('/dashboard');
    } catch (err) {
      setOrbState('error');
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Welcome back"
      subtitle="Sign in to enter your ZYQORA intelligence workspace."
      orbState={orbState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs leading-relaxed flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@company.com"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white transition-colors"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-[#A1A1AA] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="rounded border-white/20 bg-[#03030A] accent-[#A855F7]"
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="text-[#00D9FF] hover:text-white transition-colors">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          <span>{busy ? 'Authenticating...' : 'Login'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="relative py-2 flex items-center justify-center">
          <div className="border-t border-white/10 w-full" />
          <span className="px-3 text-xs text-zinc-500 bg-[#080817] whitespace-nowrap">or continue with</span>
          <div className="border-t border-white/10 w-full" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-[#03030A] hover:border-[#00D9FF]/60 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
        >
          <span>Continue with Google</span>
        </button>

        <p className="text-center text-xs text-[#A1A1AA] pt-2">
          New to ZYQORA AI?{' '}
          <Link to="/signup" className="text-[#00D9FF] hover:text-white font-medium">
            Create an account
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function SignupPage() {
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orbState, setOrbState] = useState<OrbState>('idle');

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError('Please complete all required fields.');
      setOrbState('error');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      setOrbState('error');
      return;
    }
    if (strength.score < 2) {
      setError('Please choose a stronger password (at least 8 characters with letters and numbers).');
      setOrbState('error');
      return;
    }
    if (!terms) {
      setError('Please accept the Terms of Service and Privacy Policy.');
      setOrbState('error');
      return;
    }

    setBusy(true);
    setError('');
    setOrbState('thinking');
    try {
      await signUpWithEmail(name.trim(), email.trim(), password);
      setOrbState('success');
      navigate('/verify-email');
    } catch (err) {
      setOrbState('error');
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError('');
    setOrbState('thinking');
    try {
      await signInWithGoogle();
      setOrbState('success');
      navigate('/dashboard');
    } catch (err) {
      setOrbState('error');
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Create your account"
      subtitle="Initialize your ZYQORA workspace in seconds."
      orbState={orbState}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs leading-relaxed flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="signup-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Full Name
          </label>
          <input
            id="signup-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Ada Lovelace"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Email Address
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@company.com"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPass ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((seg) => (
                  <div
                    key={seg}
                    className={`h-1 rounded-full transition-colors ${
                      strength.score >= seg
                        ? strength.score >= 3
                          ? 'bg-[#00D9FF]'
                          : 'bg-[#A855F7]'
                        : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] text-[#A1A1AA] flex justify-between">
                <span>Password strength: {strength.label}</span>
                <span>8+ chars, number & symbol recommended</span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="signup-confirm" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Confirm Password
          </label>
          <input
            id="signup-confirm"
            type={showPass ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            placeholder="Re-enter password"
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#A1A1AA] cursor-pointer">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
            className="mt-0.5 rounded border-white/20 bg-[#03030A] accent-[#A855F7]"
          />
          <span>
            I accept the{' '}
            <Link to="/terms" className="text-[#00D9FF] underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-[#00D9FF] underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] via-[#A855F7] to-[#2563EB] hover:brightness-110 text-white text-sm font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          <span>{busy ? 'Creating Account...' : 'Create Account'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="relative py-1 flex items-center justify-center">
          <div className="border-t border-white/10 w-full" />
          <span className="px-3 text-xs text-zinc-500 bg-[#080817] whitespace-nowrap">or</span>
          <div className="border-t border-white/10 w-full" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-[#03030A] hover:border-[#00D9FF]/60 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          Continue with Google
        </button>

        <p className="text-center text-xs text-[#A1A1AA] pt-1">
          Already have an account?{' '}
          <Link to="/login" className="text-[#00D9FF] hover:text-white font-medium">
            Login
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function ForgotPasswordPage() {
  const { sendResetEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your account email address.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await sendResetEmail(email.trim());
      setSent(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Reset your password"
      subtitle="We will send a secure password recovery link to your inbox."
      orbState={sent ? 'success' : 'idle'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {sent && (
          <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>Password reset instructions have been sent to {email}.</span>
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Account Email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          {busy ? 'Sending...' : 'Send Recovery Link'}
        </button>
        <p className="text-center text-xs text-[#A1A1AA]">
          <Link to="/login" className="text-[#00D9FF] hover:text-white">
            Return to Login
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const oobCode = params.get('oobCode') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oobCode) {
      setError('Missing password reset code. Request a recovery email from Forgot Password first.');
      return;
    }
    if (password.length < 8 || password !== confirm) {
      setError('Passwords must match and be at least 8 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setDone(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Set a new password"
      subtitle="Choose a strong credential for your ZYQORA AI account."
      orbState={done ? 'success' : 'idle'}
    >
      <form onSubmit={handleReset} className="space-y-4">
        {done && (
          <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs">
            Your password has been updated. You can now sign in.
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-xs">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="reset-pass" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            New Password
          </label>
          <input
            id="reset-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
            Confirm New Password
          </label>
          <input
            id="reset-confirm"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] text-white text-sm font-medium cursor-pointer"
        >
          {busy ? 'Updating...' : 'Update Password'}
        </button>
        <p className="text-center text-xs text-[#A1A1AA]">
          <Link to="/login" className="text-[#00D9FF] hover:text-white">
            Back to Login
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export function VerifyEmailPage() {
  const { user, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCheck = async () => {
    if (!user) return;
    setBusy(true);
    await user.reload();
    setBusy(false);
    if (user.emailVerified) {
      navigate('/dashboard');
    } else {
      setMessage('Verification is still pending. Please check your inbox and spam folder.');
    }
  };

  const handleResend = async () => {
    setBusy(true);
    try {
      await resendVerificationEmail();
      setMessage('A fresh verification email has been sent.');
    } catch (err) {
      setMessage(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Email verification"
      subtitle="Verify your address to unlock full workspace sync and creation."
      orbState={user?.emailVerified ? 'success' : 'listening'}
    >
      <div className="space-y-4">
        <div className="p-4 rounded-xl border border-white/10 bg-[#03030A] space-y-1">
          <div className="text-xs text-[#A1A1AA]">Verification Status</div>
          <div className="text-sm font-medium text-white">
            {user
              ? user.emailVerified
                ? `Verified (${user.email})`
                : `Pending verification (${user.email})`
              : 'No active session'}
          </div>
        </div>
        {message && <p className="text-xs text-[#00D9FF]">{message}</p>}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleCheck}
            disabled={busy || !user}
            className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            Check Verification Status
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={busy || !user}
            className="w-full py-2.5 px-4 rounded-lg border border-white/15 text-white text-sm font-medium hover:border-[#00D9FF]/60 cursor-pointer disabled:opacity-50"
          >
            Resend Verification Email
          </button>
          <Link to="/dashboard" className="text-center text-xs text-[#A1A1AA] hover:text-white pt-1">
            Continue to Dashboard →
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  );
}
