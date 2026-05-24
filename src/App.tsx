import { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { isDemoMode, demoStore, supabase } from './lib/supabase';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Newsletters from './pages/Newsletters';
import Invoices from './pages/Invoices';
import AdminLogins from './pages/AdminLogins';

function AppContent() {
  // Session handling
  const [sessionEmail, setSessionEmail] = useState<string | null>(() => {
    return localStorage.getItem('dbl_admin_session_email');
  });
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    return localStorage.getItem('dbl_admin_session_token');
  });

  // Active Tab
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Centralized State Lists
  const [leads, setLeads] = useState<any[]>([]);
  const [newsletters, setNewsletters] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Sync session validation
  useEffect(() => {
    if (!isDemoMode && sessionToken) {
      // Confirm session with Supabase
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session) {
          handleLogout();
        }
      });
    }
  }, [sessionToken]);

  // Load datasets on session activate
  useEffect(() => {
    if (sessionToken) {
      fetchData();
    }
  }, [sessionToken]);

  const fetchData = async () => {
    setLoading(true);
    if (isDemoMode) {
      // Load from local storage demo store
      setLeads(demoStore.getLeads());
      setNewsletters(demoStore.getNewsletters());
      setInvoices(demoStore.getInvoices());
      setQuotes(demoStore.getQuotes());
    } else {
      try {
        // Query live Supabase
        const { data: leadsData, error: leadsError } = await supabase
          .from('leads')
          .select('*')
          .order('created_at', { ascending: false });

        const { data: newslettersData, error: newslettersError } = await supabase
          .from('newsletters')
          .select('*')
          .order('created_at', { ascending: false });

        if (leadsError) throw leadsError;
        if (newslettersError) throw newslettersError;

        setLeads(leadsData || []);
        setNewsletters(newslettersData || []);
        setInvoices([]);
        setQuotes([]);
      } catch (err) {
        console.error('Failed to query Supabase datasets. Falling back to Demo datasets.', err);
        // Fallback silently to mock store to keep dashboard robust
        setLeads(demoStore.getLeads());
        setNewsletters(demoStore.getNewsletters());
        setInvoices(demoStore.getInvoices());
        setQuotes(demoStore.getQuotes());
      }
    }
    setLoading(false);
  };

  const handleLoginSuccess = (email: string, token: string) => {
    localStorage.setItem('dbl_admin_session_email', email);
    localStorage.setItem('dbl_admin_session_token', token);
    setSessionEmail(email);
    setSessionToken(token);
  };

  const handleLogout = async () => {
    if (!isDemoMode) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem('dbl_admin_session_email');
    localStorage.removeItem('dbl_admin_session_token');
    setSessionEmail(null);
    setSessionToken(null);
    setActiveTab('dashboard');
  };

  // If session is empty, render the premium custom login card page
  if (!sessionToken || !sessionEmail) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Render specific tab content
  const renderTabContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center space-y-3">
            <div className="w-10 h-10 border-4 border-orange border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-brown/65 dark:text-white/40 font-bold uppercase tracking-widest">Gathering Pipelines...</p>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            leads={leads} 
            newsletters={newsletters} 
            setActiveTab={setActiveTab} 
          />
        );
      case 'leads':
        return <Leads leads={leads} onLeadsUpdated={setLeads} />;
      case 'newsletters':
        return <Newsletters newsletters={newsletters} onNewslettersUpdated={setNewsletters} />;
      case 'invoices':
        return (
          <Invoices 
            invoices={invoices} 
            onInvoicesUpdated={setInvoices} 
            quotes={quotes}
            onQuotesUpdated={setQuotes}
          />
        );
      case 'admins':
        return <AdminLogins />;
      default:
        return <Dashboard leads={leads} newsletters={newsletters} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-cream text-brown dark:bg-[#120804] dark:text-[#FAF6F1] flex transition-colors duration-300">
      
      {/* Sidebar Controls */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onLogout={handleLogout}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        sessionEmail={sessionEmail}
      />

      {/* Main View Area */}
      <main className="flex-1 md:pl-64 min-h-screen p-6 md:p-12 pb-24 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {renderTabContent()}
        </div>
      </main>

    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
