import { useState } from 'react';
import { Wallet, Mail, Lock, User, ArrowRight, Check, X } from 'lucide-react';
import { loginUser, registerUser } from '../services/api';

const checkPasswordRules = (password) => ({
  length: password.length >= 8,
  upper: /[A-Z]/.test(password),
  lower: /[a-z]/.test(password),
  number: /\d/.test(password),
  special: /[@$!%*?&#^()_\-+=]/.test(password),
});

export default function AuthPage({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const rules = checkPasswordRules(password);
  const isPasswordValid =
    rules.length && rules.upper && rules.lower && rules.number && rules.special;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isLogin && !isPasswordValid) {
      setError('Please meet all password requirements before signing up.');
      return;
    }

    setLoading(true);

    try {
      const payload = isLogin ? { email, password } : { name, email, password };
      const { data } = isLogin
        ? await loginUser(payload)
        : await registerUser(payload);

      localStorage.setItem('splitease_token', data.token);
      localStorage.setItem('splitease_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f6f9f8] via-[#fffdf9] to-[#eef6f5] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-teal-100 rounded-3xl shadow-lg shadow-teal-100/60 p-8 space-y-6">
        {/* Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-500 text-white flex items-center justify-center shadow-md shadow-teal-200">
            <Wallet size={24} />
          </div>
          <h1 className="text-2xl font-bold text-teal-950 tracking-tight">
            {isLogin ? 'Welcome back to SplitEase' : 'Create your account'}
          </h1>
          <p className="text-sm text-stone-500">
            {isLogin
              ? 'Sign in to manage your groups and settlements.'
              : 'Start splitting group expenses effortlessly.'}
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-2.5 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="relative">
              <User
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                required
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
            </div>
          )}

          <div className="relative">
            <Mail
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
            />
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="password"
                required
                placeholder={isLogin ? 'Password' : 'Create a strong password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-stone-200 bg-stone-50/70 focus:bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
            </div>

            {/* Live Password Requirements (Only on Sign Up) */}
            {!isLogin && (
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-1.5 text-xs">
                {[
                  { ok: rules.length, label: 'At least 8 characters' },
                  { ok: rules.upper, label: 'One uppercase letter (A-Z)' },
                  { ok: rules.lower, label: 'One lowercase letter (a-z)' },
                  { ok: rules.number, label: 'One number (0-9)' },
                  { ok: rules.special, label: 'One special character (@$!%*?&#)' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2 font-medium ${
                      item.ok ? 'text-emerald-700' : 'text-stone-500'
                    }`}
                  >
                    {item.ok ? <Check size={13} /> : <X size={13} className="text-stone-400" />}
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || (!isLogin && !isPasswordValid)}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm shadow-teal-200 flex items-center justify-center gap-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
            <ArrowRight size={16} />
          </button>
        </form>

        <p className="text-center text-sm text-stone-600">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setPassword('');
            }}
            className="font-semibold text-teal-700 hover:underline"
          >
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}