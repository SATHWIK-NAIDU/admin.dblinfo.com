import React, { useState, useEffect } from 'react';
import { Search, Download, Trash2, MailPlus, Mail, Calendar, AlertCircle } from 'lucide-react';
import { isDemoMode, demoStore, supabase } from '../lib/supabase';

interface Newsletter {
  id: string;
  email: string;
  created_at: string;
}

interface NewslettersProps {
  newsletters: Newsletter[];
  onNewslettersUpdated: (updated: Newsletter[]) => void;
}

export default function Newsletters({ newsletters, onNewslettersUpdated }: NewslettersProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredNewsletters, setFilteredNewsletters] = useState<Newsletter[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync internal filtering
  useEffect(() => {
    let result = [...newsletters];
    
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(n => n.email.toLowerCase().includes(term));
    }
    
    setFilteredNewsletters(result);
  }, [newsletters, searchTerm]);

  // Handle manual insert
  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const emailToSubmit = newEmail.trim();

    if (!emailToSubmit) return;
    
    // Validate format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailToSubmit)) {
      setError('Please provide a valid email structure.');
      return;
    }

    // Check duplicate
    if (newsletters.some(n => n.email.toLowerCase() === emailToSubmit.toLowerCase())) {
      setError('This email is already logged in the subscription database.');
      return;
    }

    setAdding(true);

    if (isDemoMode) {
      setTimeout(() => {
        const updated = demoStore.addNewsletter(emailToSubmit);
        onNewslettersUpdated(updated);
        setNewEmail('');
        setAdding(false);
      }, 500);
    } else {
      try {
        const { data, error } = await supabase
          .from('newsletters')
          .insert([{ email: emailToSubmit }])
          .select();

        if (error) throw error;

        if (data) {
          const updated = [data[0], ...newsletters];
          onNewslettersUpdated(updated);
          setNewEmail('');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to register subscription.');
      } finally {
        setAdding(false);
      }
    }
  };

  // Handle subscription delete
  const handleDeleteEmail = async (id: string, email: string) => {
    if (!window.confirm(`Are you sure you want to remove ${email} from the newsletters distribution list?`)) return;

    if (isDemoMode) {
      const updated = demoStore.deleteNewsletter(id);
      onNewslettersUpdated(updated);
    } else {
      try {
        const { error } = await supabase
          .from('newsletters')
          .delete()
          .eq('id', id);

        if (error) throw error;

        const updated = newsletters.filter(n => n.id !== id);
        onNewslettersUpdated(updated);
      } catch (err) {
        console.error('Failed to delete email from Supabase:', err);
      }
    }
  };

  // CSV Export Engine
  const handleExportCSV = () => {
    if (newsletters.length === 0) {
      alert('Subscription database is currently empty.');
      return;
    }

    const headers = ['ID', 'Email Address', 'Subscription Date'];
    const rows = newsletters.map(n => [
      n.id,
      n.email,
      new Date(n.created_at).toISOString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `dbl_newsletter_subscribers_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-4xl font-serif font-bold text-brown dark:text-cream leading-tight">
            Newsletters & Subscriptions
          </h1>
          <p className="text-sm text-brown/60 dark:text-white/50 mt-1.5 font-medium">
            Monitor, insert and export mailing lists captured from DBL landing pages and pops overlay widgets.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 py-3 px-4 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer shrink-0"
        >
          <Download size={14} />
          Export Subscribers (CSV)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Side: Email Listing grid (cols 2) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Filtering panel */}
          <div className="bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm flex items-center justify-between">
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brown/40 dark:text-white/40">
                <Search size={16} />
              </div>
              <input
                type="text"
                placeholder="Search email list addresses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-4 py-2.5 rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 text-brown dark:text-cream text-xs placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange transition-all"
              />
            </div>
          </div>

          {/* List items block */}
          <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-brown/[0.02] dark:bg-white/[0.02] border-b border-brown/8 dark:border-white/10">
                  <tr className="text-brown/40 dark:text-white/35 font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Mailing Address</th>
                    <th className="px-6 py-4">Subscription Date</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brown/5 dark:divide-white/5 font-sans">
                  {filteredNewsletters.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-brown/40 dark:text-white/40 font-medium">
                        No subscribers registered under this query.
                      </td>
                    </tr>
                  ) : (
                    filteredNewsletters.map((ns) => (
                      <tr key={ns.id} className="hover:bg-brown/2 dark:hover:bg-white/2 transition-colors">
                        <td className="px-6 py-4 flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-orange/5 border border-orange/15 text-orange shrink-0">
                            <Mail size={14} />
                          </div>
                          <span className="font-semibold text-brown dark:text-cream text-sm break-all">{ns.email}</span>
                        </td>
                        <td className="px-6 py-4 text-brown/65 dark:text-white/50 font-medium">
                          <div className="flex items-center gap-1">
                            <Calendar size={12} className="text-brown/30" />
                            {new Date(ns.created_at).toLocaleString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDeleteEmail(ns.id, ns.email)}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-500/5 transition-colors cursor-pointer"
                            title="Delete Subscription"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Manual Insertion Form (col 1) */}
        <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm sticky top-6 space-y-6">
          <div className="border-b border-brown/5 dark:border-white/5 pb-4">
            <h3 className="text-lg font-serif font-bold text-brown dark:text-cream">Add Subscriber</h3>
            <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5 font-medium">Register manual/offline additions</p>
          </div>

          <form onSubmit={handleAddEmail} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="manual-email" className="block text-[10px] font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">
                Email Address
              </label>
              <input
                id="manual-email"
                type="email"
                placeholder="subscriber@domain.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="block w-full rounded-xl border border-brown/15 bg-white/50 px-3.5 py-2.5 text-brown dark:text-white placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange text-xs transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={adding}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
            >
              <MailPlus size={14} />
              {adding ? 'Registering...' : 'Register Subscription'}
            </button>
          </form>

          <div className="pt-4 border-t border-brown/5 dark:border-white/5 text-[10px] text-brown/45 dark:text-white/35 leading-relaxed font-medium">
            💡 Subscribers added through here will immediately display in live feeds and compile cleanly into CSV data sheets.
          </div>
        </div>

      </div>

    </div>
  );
}
