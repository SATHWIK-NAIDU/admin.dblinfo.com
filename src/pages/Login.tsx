import { useState } from 'react';
import { supabase, isDemoMode, demoStore } from '../lib/supabase';
import { Eye, EyeOff, ShieldAlert, KeyRound, Sparkles } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (email: string, sessionToken: string) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Enforced light theme (always visible)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate entries
    if (!email || !password) {
      setError('Please fill in all fields.');
      setLoading(false);
      return;
    }

    if (isDemoMode) {
      // High-fidelity Developer Demo login bypass
      setTimeout(() => {
        const matchedUser = demoStore.validateUser(email, password);
        if (matchedUser) {
          onLoginSuccess(matchedUser.email, `demo-session-token-${Date.now()}`);
        } else {
          setError('Demo credentials invalid. Double check your email and password.');
        }
        setLoading(false);
      }, 800);
    } else {
      // Live Supabase Authentication
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) {
          setError(error.message);
        } else if (data?.session) {
          onLoginSuccess(email, data.session.access_token);
        }
      } catch (err: any) {
        setError(err.message || 'An unexpected error occurred.');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-cream text-brown dark:bg-[#120804] dark:text-[#FAF6F1] flex flex-col justify-center py-12 px-6 lg:px-8 relative overflow-hidden transition-colors duration-300">
      
      {/* Decorative Brand Circles */}
      <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-orange/5 dark:bg-orange/2 blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-brown/5 dark:bg-white/2 blur-3xl" />



      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        {/* Brand Logo Icon */}
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brown dark:bg-orange text-cream shadow-md mb-6">
          <KeyRound size={26} />
        </div>
        
        <h2 className="text-4xl font-serif font-bold tracking-tight mb-2">
          DBL Control Center
        </h2>
        <p className="text-sm text-brown/60 dark:text-white/50 font-medium">
          Secure admin dashboard for managing leads, CRM and invoices
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/60 dark:bg-[#1C0F08]/80 backdrop-blur-xl border border-brown/8 dark:border-white/10 py-10 px-6 shadow-xl rounded-3xl sm:px-10">
          
          <form className="space-y-6" onSubmit={handleLogin}>
            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm font-medium flex items-center gap-2">
                <ShieldAlert size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Database Status Alert */}
            {isDemoMode ? (
              <div className="p-4 rounded-xl bg-orange/10 border border-orange/20 text-orange dark:text-orange-lt text-xs leading-relaxed">
                <div className="font-bold flex items-center gap-1.5 mb-1 text-sm">
                  <Sparkles size={14} />
                  Local Demo Mode Active
                </div>
                Database setup not detected in environment. Account actions persist in local storage.
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-green-500/5 border border-green-500/10 text-green-600 dark:text-green-400 text-xs leading-relaxed flex items-center gap-2 font-medium">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Connected to Supabase Database (Live)
              </div>
            )}

            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-brown/60 dark:text-white/60 mb-2">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="you@dblinfo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full rounded-xl border border-brown/15 bg-white/50 px-4 py-3 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange sm:text-sm transition-all"
              />
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-brown/60 dark:text-white/60 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-xl border border-brown/15 bg-white/50 pl-4 pr-12 py-3 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange sm:text-sm transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-brown/40 dark:text-white/40 hover:text-brown dark:hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3.5 px-4 rounded-xl text-sm font-semibold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
              </button>
            </div>

          </form>
          
        </div>
      </div>
    </div>
  );
}
