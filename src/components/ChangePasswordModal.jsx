import { useState } from 'react';
import { KeyRound, LoaderCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function ChangePasswordModal({ onClose }) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const handleChange = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (form.newPassword !== form.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setBusy(true);
    try {
      const data = await changePassword(form.currentPassword, form.newPassword);
      setSuccess(data.message);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl">
        <div className="relative flex items-center justify-between gap-4 overflow-hidden bg-gradient-to-r from-[#800020] via-[#6d001b] to-[#4a0512] px-5 py-4">
          <div className="pointer-events-none absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'repeating-linear-gradient(135deg, #fff 0, #fff 1px, transparent 1px, transparent 14px)' }} />
          <div className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.14] text-white ring-1 ring-white/[0.25]">
              <KeyRound size={20} />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">Change Password</h2>
              <p className="mt-0.5 text-xs text-white/70">Update your account password securely</p>
            </div>
          </div>
          <button aria-label="Close" className="relative rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="p-5">
          {success ? (
            <div>
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>
              <button
                onClick={onClose}
                className="mt-4 w-full rounded-lg bg-gradient-to-r from-[#800020] to-[#5c0716] py-2.5 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(128,0,32,0.9)] transition hover:brightness-110"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block text-sm">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-neutral-500">Current password</span>
                <input
                  type="password"
                  required
                  value={form.currentPassword}
                  onChange={handleChange('currentPassword')}
                  className="h-11 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-900 outline-none transition focus:border-[#800020] focus:bg-white focus:ring-2 focus:ring-[#800020]/[0.12]"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-neutral-500">New password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.newPassword}
                  onChange={handleChange('newPassword')}
                  placeholder="Minimum 8 characters"
                  className="h-11 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#800020] focus:bg-white focus:ring-2 focus:ring-[#800020]/[0.12]"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.06em] text-neutral-500">Confirm new password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                  className="h-11 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-900 outline-none transition focus:border-[#800020] focus:bg-white focus:ring-2 focus:ring-[#800020]/[0.12]"
                />
              </label>

              {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#800020] to-[#5c0716] py-2.5 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgba(128,0,32,0.9)] transition hover:brightness-110 disabled:opacity-60"
              >
                {busy && <LoaderCircle size={16} className="animate-spin" />}
                Update password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
