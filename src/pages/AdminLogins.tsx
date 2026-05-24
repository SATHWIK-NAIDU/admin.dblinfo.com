import React, { useState, useEffect } from 'react';
import { isDemoMode, demoStore } from '../lib/supabase';
import { 
  Shield, 
  UserPlus, 
  ExternalLink, 
  Lock, 
  AlertCircle, 
  Sparkles, 
  Database, 
  Mail,
  UserCheck,
  CheckCircle2,
  KeyRound
} from 'lucide-react';

export default function AdminLogins() {
  const [users, setUsers] = useState<any[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [visiblePasswords, setVisiblePasswords] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    if (isDemoMode) {
      setUsers(demoStore.getUsers());
    }
  }, []);

  const togglePasswordVisibility = (email: string) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [email]: !prev[email]
    }));
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const emailToSubmit = newEmail.trim();
    if (!emailToSubmit || !newPassword || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailToSubmit)) {
      setError('Please enter a valid email structure.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setAdding(true);

    setTimeout(() => {
      try {
        const updated = demoStore.addUser(emailToSubmit, newPassword);
        setUsers(updated);
        setNewEmail('');
        setNewPassword('');
        setConfirmPassword('');
        setSuccess(`Login created successfully for ${emailToSubmit}!`);
      } catch (err: any) {
        setError(err.message || 'Failed to create mock login.');
      } finally {
        setAdding(false);
      }
    }, 600);
  };

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div>
        <h1 className="text-4xl font-serif font-bold text-brown dark:text-cream leading-tight">
          Admin Logins & Security
        </h1>
        <p className="text-sm text-brown/60 dark:text-white/50 mt-1.5 font-medium">
          Manage system login credentials, inspect developer credentials, and review live environment database security.
        </p>
      </div>

      {isDemoMode ? (
        /* ==================== DEMO MODE VIEW ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Side: Users list */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm flex items-center gap-2">
              <Sparkles size={16} className="text-orange" />
              <span className="text-xs font-bold uppercase tracking-wider text-brown/70 dark:text-cream/80">Local Demo User Registry</span>
            </div>

            <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-brown/[0.02] dark:bg-white/[0.02] border-b border-brown/8 dark:border-white/10">
                    <tr className="text-brown/40 dark:text-white/35 font-bold uppercase tracking-wider">
                      <th className="px-6 py-4">User Account</th>
                      <th className="px-6 py-4">Password</th>
                      <th className="px-6 py-4">Assigned Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brown/5 dark:divide-white/5 font-sans">
                    {users.map((u) => (
                      <tr key={u.email} className="hover:bg-brown/2 dark:hover:bg-white/2 transition-colors">
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-orange/5 border border-orange/15 text-orange shrink-0">
                            <Mail size={14} />
                          </div>
                          <span className="font-semibold text-brown dark:text-cream text-sm break-all">{u.email}</span>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-brown/75 dark:text-white/60">
                          <div className="flex items-center gap-2">
                            <span>{visiblePasswords[u.email] ? u.password : '••••••••'}</span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(u.email)}
                              className="text-[10px] text-orange hover:underline font-bold uppercase tracking-wider cursor-pointer"
                            >
                              {visiblePasswords[u.email] ? 'Hide' : 'Reveal'}
                            </button>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            u.role === 'developer' 
                              ? 'bg-brown/5 text-brown border-brown/10 dark:bg-white/5 dark:text-cream dark:border-white/10' 
                              : u.role === 'admin' 
                              ? 'bg-orange/5 text-orange border-orange/10' 
                              : 'bg-green-500/5 text-green-600 border-green-500/10'
                          }`}>
                            {u.role || 'user'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Side: Create account form */}
          <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm sticky top-6 space-y-6">
            <div className="border-b border-brown/5 dark:border-white/5 pb-4">
              <h3 className="text-lg font-serif font-bold text-brown dark:text-cream flex items-center gap-2">
                <UserPlus size={18} className="text-orange" />
                Create New Login
              </h3>
              <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5 font-medium">Add credentials directly to local registry</p>
            </div>

            <form onSubmit={handleAddUser} className="space-y-4">
              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs font-semibold flex items-start gap-2">
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-green-500" />
                  <span>{success}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="user-email" className="block text-[10px] font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">
                  Email Address
                </label>
                <input
                  id="user-email"
                  type="email"
                  placeholder="name@dblinfo.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="block w-full rounded-xl border border-brown/15 bg-white/50 px-3.5 py-2.5 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange text-xs transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="user-pass" className="block text-[10px] font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">
                  Password
                </label>
                <input
                  id="user-pass"
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="block w-full rounded-xl border border-brown/15 bg-white/50 px-3.5 py-2.5 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange text-xs transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="user-confirm-pass" className="block text-[10px] font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">
                  Confirm Password
                </label>
                <input
                  id="user-confirm-pass"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="block w-full rounded-xl border border-brown/15 bg-white/50 px-3.5 py-2.5 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange text-xs transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={adding}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
              >
                <UserPlus size={14} />
                {adding ? 'Creating Login...' : 'Create Login'}
              </button>
            </form>

            <div className="pt-4 border-t border-brown/5 dark:border-white/5 text-[10px] text-brown/45 dark:text-white/35 leading-relaxed font-medium">
              💡 Created logins immediately update the local registry and can be verified by logging out and signing back in.
            </div>
          </div>
        </div>
      ) : (
        /* ==================== LIVE DATABASE MODE ==================== */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left panel: Active Security guidelines */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-4 rounded-2xl bg-green-500/5 border border-green-500/10 text-green-600 dark:text-green-400 text-xs flex items-center gap-3 font-semibold shadow-sm">
              <Database size={16} className="animate-pulse" />
              <span>Production Supabase Engine is actively connected and secure.</span>
            </div>

            <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="border-b border-brown/5 dark:border-white/5 pb-4">
                <h3 className="text-xl font-serif font-bold text-brown dark:text-cream flex items-center gap-2">
                  <Shield size={20} className="text-orange" />
                  Credentials & Database Security Cockpit
                </h3>
                <p className="text-xs text-brown/50 dark:text-white/40 mt-1 font-medium">Core guidelines for database login administration</p>
              </div>

              <div className="space-y-4 text-xs font-medium leading-relaxed text-brown/75 dark:text-cream/80">
                <div className="flex gap-4 items-start p-4 rounded-2xl bg-brown/5 dark:bg-white/2 border border-brown/10 dark:border-white/10">
                  <div className="p-2 rounded-xl bg-orange/5 text-orange border border-orange/10 shrink-0">
                    <Lock size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-brown dark:text-cream">Public Signup Disabled</h4>
                    <p className="mt-1 text-brown/65 dark:text-white/50 text-[11px]">
                      To prevent unauthorized users from registering accounts to your admin control center, the public register API has been disabled on the client. 
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start p-4 rounded-2xl bg-brown/5 dark:bg-white/2 border border-brown/10 dark:border-white/10">
                  <div className="p-2 rounded-xl bg-orange/5 text-orange border border-orange/10 shrink-0">
                    <UserCheck size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-brown dark:text-cream">Secure Management via Console</h4>
                    <p className="mt-1 text-brown/65 dark:text-white/50 text-[11px]">
                      New logins should only be registered directly through the official Supabase Dashboard by authenticated database administrators. This isolates user metadata from front-end vulnerabilities.
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start p-4 rounded-2xl bg-brown/5 dark:bg-white/2 border border-brown/10 dark:border-white/10">
                  <div className="p-2 rounded-xl bg-orange/5 text-orange border border-orange/10 shrink-0">
                    <KeyRound size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-brown dark:text-cream">Enforce Multi-Factor Authentication</h4>
                    <p className="mt-1 text-brown/65 dark:text-white/50 text-[11px]">
                      We recommend configuring Multi-Factor Authentication (MFA) and setting up Row Level Security (RLS) policies directly on Supabase to completely safeguard system tables.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right panel: Supabase link and connection metrics */}
          <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="border-b border-brown/5 dark:border-white/5 pb-4">
              <h3 className="text-lg font-serif font-bold text-brown dark:text-cream flex items-center gap-2">
                <Database size={18} className="text-orange" />
                Supabase Engine
              </h3>
              <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5 font-medium">Quick admin actions</p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-brown/5 dark:bg-white/2 border border-brown/10 dark:border-white/10 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-brown/40 dark:text-white/40">Active Project Domain</div>
                <div className="text-xs font-mono font-bold text-brown dark:text-cream select-all truncate">
                  sddsibejpgzziuosgieq.supabase.co
                </div>
              </div>

              <a
                href="https://supabase.com/dashboard/project/sddsibejpgzziuosgieq/auth/users"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer"
              >
                Go to Supabase Auth
                <ExternalLink size={14} />
              </a>
            </div>

            <div className="pt-4 border-t border-brown/5 dark:border-white/5 text-[10px] text-brown/45 dark:text-white/35 leading-relaxed font-medium">
              💡 Clicking the button opens the Supabase Console directly inside the Users administration panel, allowing you to add, invite, trigger confirm triggers, or delete logins safely.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
