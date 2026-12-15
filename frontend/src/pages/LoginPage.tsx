import { useState } from 'react';
import toast from 'react-hot-toast';
import { login } from '../api/axios';
import { BilloraWordmark } from '../components/Sidebar';
import { LockIcon } from '../components/Icons';

interface LoginPageProps {
  onSuccess: () => void;
}

export default function LoginPage({ onSuccess }: LoginPageProps) {
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setErrorMsg('Please enter the workspace password');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await login(password);
      toast.success('Signed in');
      onSuccess();
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const serverMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      const message =
        status === 429
          ? serverMsg || 'Too many login attempts. Please try again later.'
          : status === 401
            ? 'Invalid password'
            : 'Failed to sign in. Please check server availability.';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell flex items-center justify-center">
      <div className="card p-6 sm:p-8 w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="text-primary mb-5">
            <BilloraWordmark />
          </div>
          <div className="w-11 h-11 rounded-full bg-accent-soft text-accent flex items-center justify-center mb-3">
            <LockIcon size={20} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-primary">Sign in to BILLORA</h1>
          <p className="text-sm text-secondary mt-1">
            Enter the workspace password to access invoices and items
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="workspace-password" className="input-label">
              Password
            </label>
            <input
              id="workspace-password"
              type="password"
              className="input-field"
              placeholder="Enter password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              autoComplete="current-password"
              autoFocus
              required
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-danger bg-danger-soft border border-danger-border rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
