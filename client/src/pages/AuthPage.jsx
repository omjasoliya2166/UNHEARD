import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AuthPage() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // login | register | forgot | reset
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [anonymousName, setAnonymousName] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);

    try {
      if (mode === 'login') {
        const actor = await login(email, password);
        navigate(actor.role === 'admin' ? '/admin' : '/start');
      } else if (mode === 'register') {
        await register({
          username,
          email,
          password,
          anonymousName: anonymousName.trim() || undefined,
        });
        navigate('/start');
      } else if (mode === 'forgot') {
        const res = await apiRequest('/auth/forgot-password', {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ email }),
        });
        setInfo(res.message);
      } else if (mode === 'reset') {
        const res = await apiRequest('/auth/reset-password', {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ token: resetToken, password }),
        });
        setInfo(res.message);
        setMode('login');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-6 py-14">
      <div className="editorial-card p-8">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#C66A45]">
          Optional Account
        </p>
        <h1 className="mt-2 font-editorial text-4xl text-[#242424]">
          {mode === 'login' && 'Sign in'}
          {mode === 'register' && 'Create an account'}
          {mode === 'forgot' && 'Reset password'}
          {mode === 'reset' && 'Set new password'}
        </h1>
        <p className="mt-2 text-xs text-[#77736C] leading-relaxed">
          Registration is optional. You can always{' '}
          <Link to="/start" className="underline text-[#242424]">
            talk as an anonymous guest
          </Link>{' '}
          without an email or password.
        </p>

        <div className="mt-5 flex gap-4 border-b editorial-border text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`pb-2.5 font-medium cursor-pointer ${
              mode === 'login'
                ? 'border-b-2 border-[#C66A45] text-[#242424]'
                : 'text-[#77736C]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`pb-2.5 font-medium cursor-pointer ${
              mode === 'register'
                ? 'border-b-2 border-[#C66A45] text-[#242424]'
                : 'text-[#77736C]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#242424] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="quiet_listener"
                  className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#242424] mb-1">
                  Anonymous Display Name (optional)
                </label>
                <input
                  type="text"
                  value={anonymousName}
                  onChange={(e) => setAnonymousName(e.target.value)}
                  placeholder="Leave blank for a random alias"
                  className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
                />
              </div>
            </>
          )}

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-medium text-[#242424] mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
              />
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-medium text-[#242424] mb-1">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm font-mono"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-medium text-[#242424] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters with a number"
                className="w-full rounded border editorial-border bg-[#F7F5F0] px-3 py-2 text-sm"
              />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded bg-[#C66A45]/10 p-3 text-xs text-[#C66A45]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-center gap-2 rounded bg-emerald-50 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-[#222321] py-2.5 text-sm font-medium text-white hover:bg-[#C66A45] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Send Reset Instructions'
              : 'Update Password'}
          </button>
        </form>

        <div className="mt-4 flex justify-between text-xs text-[#77736C]">
          {mode === 'login' && (
            <>
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="hover:text-[#242424] underline cursor-pointer"
              >
                Forgot password?
              </button>
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="hover:text-[#242424] underline cursor-pointer"
              >
                Have a reset token?
              </button>
            </>
          )}
          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="hover:text-[#242424] underline cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
