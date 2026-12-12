import { useState } from 'react';
import { CalendarCheck2, ShieldCheck, Sparkles, Ticket, UserCheck } from 'lucide-react';

interface AuthPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthPage({ onLogin, onRegister }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin(email, password);
      } else {
        await onRegister(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setError(null);
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-10 h-80 w-80 rounded-full bg-fuchsia-600/10 blur-3xl" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/75 shadow-2xl backdrop-blur-xl lg:grid-cols-2">
        {/* Left showcase */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-950 p-8 sm:p-10">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              EventPass Ticketing Platform
            </div>

            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Discover live concerts, conferences & unforgettable nights.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Browse curated upcoming events, reserve seats with real-time availability,
              manage your bookings effortlessly, and administer venue capacities with role-based access control.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-sm text-slate-300">
            <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
              <Ticket className="h-5 w-5 shrink-0 text-indigo-400" />
              <span>Instant seat reservation with atomic inventory protection</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
              <CalendarCheck2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>Flexible self-service cancellations before event start time</span>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/50 p-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-amber-400" />
              <span>Dedicated Admin studio for event lifecycle & seat allocation</span>
            </div>
          </div>
        </div>

        {/* Right auth form */}
        <div className="p-8 sm:p-10">
          <div role="tablist" className="flex rounded-xl border border-slate-800 bg-slate-950 p-1">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  placeholder="Maya Lin"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            {error && (
              <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Register Account'}
            </button>
          </form>

          {!import.meta.env.PROD && (
            <div className="mt-7 border-t border-slate-800 pt-5">
              <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-slate-500">
                Quick Demo Credentials
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fillDemo('alex@eventpass.dev', 'User@1234')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-indigo-500/40 hover:text-white"
                >
                  <UserCheck className="h-3.5 w-3.5 text-indigo-400" />
                  Fill Attendee Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@eventpass.dev', 'Admin@1234')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-amber-500/40 hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  Fill Admin Demo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
