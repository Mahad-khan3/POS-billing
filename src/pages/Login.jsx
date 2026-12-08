import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const highlights = [
  'Real-time sales & inventory tracking',
  'Fast POS billing with printable invoices',
  'Stock alerts, reports and analytics',
];

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page grid min-h-screen bg-[#f4f5f7] lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#7A0A1E] via-[#5C0716] to-[#3a0410] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-black/20 blur-2xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold backdrop-blur">
            P
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">POS System</p>
            <p className="text-xs uppercase tracking-[0.2em] text-white/60">Store Manager</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Run your store with clarity and confidence.
          </h1>
          <p className="mt-3 text-sm text-white/70">
            A complete point of sale and inventory workspace built for busy retail teams.
          </p>
          <ul className="mt-8 space-y-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-white/85">
                <CheckCircle2 size={18} className="text-white" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/50">
          &copy; {new Date().getFullYear()} POS System. All rights reserved.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7A0A1E] to-[#5C0716] text-lg font-bold text-white">
              P
            </div>
            <p className="text-lg font-bold tracking-tight text-neutral-900">POS System</p>
          </div>

          <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-xl sm:p-8">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                Sign in to dashboard
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Use the credentials provided by your administrator.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <label className="block text-sm">
                <span className="font-medium text-neutral-600">Email or username</span>
                <div className="relative mt-1.5">
                  <Mail size={16} className="absolute left-3 top-3 text-neutral-400" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={form.email}
                    onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="admin@pos.local"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-10 pr-3 text-neutral-800 outline-none transition focus:border-[#7A0A1E] focus:bg-white"
                  />
                </div>
              </label>

              <label className="block text-sm">
                <span className="font-medium text-neutral-600">Password</span>
                <div className="relative mt-1.5">
                  <Lock size={16} className="absolute left-3 top-3 text-neutral-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={form.password}
                    onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2.5 pl-10 pr-10 text-neutral-800 outline-none transition focus:border-[#7A0A1E] focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-600"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7A0A1E] to-[#5C0716] py-2.5 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgba(122,10,30,0.9)] transition hover:brightness-110 disabled:opacity-60"
              >
                {busy && <LoaderCircle size={16} className="animate-spin" />}
                Sign in
              </button>
            </form>

            <p className="mt-6 flex items-center justify-center gap-2 border-t border-neutral-100 pt-4 text-xs text-neutral-400">
              <ShieldCheck size={14} />
              Public signup is disabled
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
