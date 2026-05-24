import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: any = null;
export let isDemoMode = true;

if (supabaseUrl && supabaseAnonKey && supabaseUrl !== 'YOUR_SUPABASE_PROJECT_URL') {
  client = createClient(supabaseUrl, supabaseAnonKey);
  isDemoMode = false;
  console.log('Supabase initialized in Live Database mode.');
} else {
  console.warn(
    'Supabase environment keys not found. Admin panel is running in DEMO MODE with high-fidelity local storage fallback.'
  );
}

export const supabase = client;

// ----------------------------------------------------
// HIGH-FIDELITY DEMO DATA STORES (Persisted in localStorage)
// ----------------------------------------------------

const DEFAULT_LEADS = [
  {
    id: 'lead-1',
    name: 'Aiden Vance',
    email: 'aiden@vancemedia.co',
    company: 'Vance Media Group',
    phone: '+1 (555) 234-5678',
    budget: '$10k - $25k',
    services_interested: 'Lead Generation, SEO Strategy',
    message: 'We are looking to scale our outbound pipeline and need high-quality pre-qualified leads in the enterprise software space. Let\'s hop on a call next week!',
    status: 'New',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString()
  },
  {
    id: 'lead-2',
    name: 'Clara Sterling',
    email: 'c.sterling@sterlingfin.com',
    company: 'Sterling Financial Services',
    phone: '+1 (555) 987-6543',
    budget: '$25k - $50k',
    services_interested: 'PPC Management, Content Strategy',
    message: 'Seeking a digital agency that understands financial compliance. We want to run Google Search campaigns targeting high-net-worth individuals.',
    status: 'Contacted',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString()
  },
  {
    id: 'lead-3',
    name: 'Marcus Brody',
    email: 'marcus@aurorafashion.io',
    company: 'Aurora Apparel',
    phone: '+44 20 7946 0958',
    budget: '$5k - $10k',
    services_interested: 'Web Development',
    message: 'Our Shopify store needs a visual redesign to align with our new high-end minimalist branding. Please send some relevant case studies.',
    status: 'Closed',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString()
  },
  {
    id: 'lead-4',
    name: 'Elena Rostova',
    email: 'elena@rostovatech.ru',
    company: 'Rostova Technology',
    phone: '+7 495 123-45-67',
    budget: '$50k+',
    services_interested: 'Complete Marketing Pipeline',
    message: 'We are launching a new cybersecurity SaaS product in North America. Need a robust end-to-end strategy, including email outreach and landing page optimization.',
    status: 'New',
    created_at: new Date(Date.now() - 3600000 * 120).toISOString()
  }
];

const DEFAULT_NEWSLETTERS = [
  { id: 'ns-1', email: 'newsletter-lead@gmail.com', created_at: new Date(Date.now() - 3600000 * 4).toISOString() },
  { id: 'ns-2', email: 'sophia.chen@innovate.tech', created_at: new Date(Date.now() - 3600000 * 18).toISOString() },
  { id: 'ns-3', email: 'm.jacobs@horizonventures.com', created_at: new Date(Date.now() - 3600000 * 72).toISOString() },
  { id: 'ns-4', email: 'contact@designbyoliver.co', created_at: new Date(Date.now() - 3600000 * 144).toISOString() },
  { id: 'ns-5', email: 'harper.green@sustainably.org', created_at: new Date(Date.now() - 3600000 * 200).toISOString() }
];

const DEFAULT_INVOICES = [
  {
    id: 'inv-1',
    invoice_number: 'INV-2026-001',
    client_name: 'Elena Rostova',
    client_email: 'elena@rostovatech.ru',
    client_company: 'Rostova Technology',
    issue_date: '2026-05-10',
    due_date: '2026-06-10',
    status: 'Sent',
    tax_rate: 8,
    discount: 500,
    subtotal: 12500,
    total: 13000,
    notes: 'Invoiced for Phase 1: Market Research, SaaS Competitor Analysis, and Landing Page Design sprint.',
    created_at: '2026-05-10T10:00:00.000Z',
    items: [
      { id: 'item-1-1', description: 'Enterprise Market Research & Competitor Mapping', quantity: 1, unit_price: 4500, amount: 4500 },
      { id: 'item-1-2', description: 'Landing Page High-Fidelity UX Design (Figma UI Sprint)', quantity: 2, unit_price: 3500, amount: 7000 },
      { id: 'item-1-3', description: 'Outbound Cold Email Setup & Scriptwriting Copy', quantity: 1, unit_price: 1000, amount: 1000 }
    ]
  },
  {
    id: 'inv-2',
    invoice_number: 'INV-2026-002',
    client_name: 'Clara Sterling',
    client_email: 'c.sterling@sterlingfin.com',
    client_company: 'Sterling Financial Services',
    issue_date: '2026-04-15',
    due_date: '2026-05-15',
    status: 'Paid',
    tax_rate: 0,
    discount: 0,
    subtotal: 5500,
    total: 5500,
    notes: 'DBL SEO optimization monthly retainer and preliminary keyword analysis report.',
    created_at: '2026-04-15T08:30:00.000Z',
    items: [
      { id: 'item-2-1', description: 'DBL Strategic SEO Consultation & Site Audit', quantity: 1, unit_price: 2500, amount: 2500 },
      { id: 'item-2-2', description: 'Monthly Content Engine (4 Compliant Research Articles)', quantity: 4, unit_price: 750, amount: 3000 }
    ]
  },
  {
    id: 'inv-3',
    invoice_number: 'INV-2026-003',
    client_name: 'Marcus Brody',
    client_email: 'marcus@aurorafashion.io',
    client_company: 'Aurora Apparel',
    issue_date: '2026-04-01',
    due_date: '2026-05-01',
    status: 'Overdue',
    tax_rate: 10,
    discount: 0,
    subtotal: 3000,
    total: 3300,
    notes: 'Responsive Shopify Customization and checkout styling refinements.',
    created_at: '2026-04-01T14:15:00.000Z',
    items: [
      { id: 'item-3-1', description: 'Shopify Minimalist Theme Code Customizations', quantity: 12, unit_price: 250, amount: 3000 }
    ]
  }
];

const DEFAULT_USERS = [
  { email: 'admin@dblinfo.com', password: 'Sathwik@3159', role: 'admin' }
];

const DEFAULT_QUOTES = [
  {
    id: 'q-1',
    quote_number: 'QT-2026-001',
    client_name: 'Elena Rostova',
    client_email: 'elena@rostovatech.ru',
    client_company: 'Rostova Technology',
    issue_date: '2026-05-15',
    valid_until: '2026-06-15',
    status: 'Sent',
    tax_rate: 8,
    discount: 500,
    subtotal: 12500,
    total: 13000,
    notes: 'Quote for Phase 1: Market Research, SaaS Competitor Analysis, and Landing Page Design sprint.',
    created_at: '2026-05-15T10:00:00.000Z',
    items: [
      { id: 'q-item-1-1', description: 'Enterprise Market Research & Competitor Mapping', quantity: 1, unit_price: 4500, amount: 4500 },
      { id: 'q-item-1-2', description: 'Landing Page High-Fidelity UX Design (Figma UI Sprint)', quantity: 2, unit_price: 3500, amount: 7000 },
      { id: 'q-item-1-3', description: 'Outbound Cold Email Setup & Scriptwriting Copy', quantity: 1, unit_price: 1000, amount: 1000 }
    ]
  },
  {
    id: 'q-2',
    quote_number: 'QT-2026-002',
    client_name: 'Aiden Vance',
    client_email: 'aiden@vancemedia.co',
    client_company: 'Vance Media Group',
    issue_date: '2026-05-20',
    valid_until: '2026-06-20',
    status: 'Signed',
    tax_rate: 0,
    discount: 0,
    subtotal: 8500,
    total: 8500,
    notes: 'Strategic advertising pipeline setup & performance channels audit.',
    signature_name: 'Aiden Vance',
    signed_at: new Date(Date.now() - 3600000 * 5).toISOString(),
    created_at: '2026-05-20T08:30:00.000Z',
    items: [
      { id: 'q-item-2-1', description: 'DBL SEO Optimization audit & initial research report', quantity: 1, unit_price: 3500, amount: 3500 },
      { id: 'q-item-2-2', description: 'AdWords & Meta Conversion Funnel Setup Sprint', quantity: 1, unit_price: 5000, amount: 5000 }
    ]
  }
];

// Initialize local stores if empty
if (isDemoMode) {
  if (!localStorage.getItem('dbl_mock_leads')) {
    localStorage.setItem('dbl_mock_leads', JSON.stringify(DEFAULT_LEADS));
  }
  if (!localStorage.getItem('dbl_mock_newsletters')) {
    localStorage.setItem('dbl_mock_newsletters', JSON.stringify(DEFAULT_NEWSLETTERS));
  }
  if (!localStorage.getItem('dbl_mock_invoices')) {
    localStorage.setItem('dbl_mock_invoices', JSON.stringify(DEFAULT_INVOICES));
  }
  if (!localStorage.getItem('dbl_mock_quotes')) {
    localStorage.setItem('dbl_mock_quotes', JSON.stringify(DEFAULT_QUOTES));
  }
  
  // Force reset default users to Sathwik@3159 credentials immediately so changes register without manual cache clearing
  const existingUsers = localStorage.getItem('dbl_mock_users');
  if (!existingUsers || existingUsers.includes('admin123') || existingUsers.includes('dev123')) {
    localStorage.setItem('dbl_mock_users', JSON.stringify(DEFAULT_USERS));
  }
}

// Helper methods for active data fetching/mutating
export const demoStore = {
  // --- USERS / LOGINS ---
  getUsers: () => {
    return JSON.parse(localStorage.getItem('dbl_mock_users') || '[]');
  },
  addUser: (email: string, password: string) => {
    const list = demoStore.getUsers();
    if (list.some((u: any) => u.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const newEntry = { email, password, role: 'user' };
    const updated = [...list, newEntry];
    localStorage.setItem('dbl_mock_users', JSON.stringify(updated));
    return updated;
  },
  validateUser: (email: string, password: string) => {
    const list = demoStore.getUsers();
    return list.find((u: any) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  },

  // --- LEADS ---
  getLeads: () => {
    return JSON.parse(localStorage.getItem('dbl_mock_leads') || '[]');
  },
  updateLeadStatus: (id: string, status: string) => {
    const leads = demoStore.getLeads();
    const updated = leads.map((l: any) => l.id === id ? { ...l, status } : l);
    localStorage.setItem('dbl_mock_leads', JSON.stringify(updated));
    return updated;
  },
  deleteLead: (id: string) => {
    const leads = demoStore.getLeads();
    const filtered = leads.filter((l: any) => l.id !== id);
    localStorage.setItem('dbl_mock_leads', JSON.stringify(filtered));
    return filtered;
  },

  // --- NEWSLETTERS ---
  getNewsletters: () => {
    return JSON.parse(localStorage.getItem('dbl_mock_newsletters') || '[]');
  },
  addNewsletter: (email: string) => {
    const list = demoStore.getNewsletters();
    if (list.some((n: any) => n.email === email)) return list;
    const newEntry = { id: `ns-${Date.now()}`, email, created_at: new Date().toISOString() };
    const updated = [newEntry, ...list];
    localStorage.setItem('dbl_mock_newsletters', JSON.stringify(updated));
    return updated;
  },
  deleteNewsletter: (id: string) => {
    const list = demoStore.getNewsletters();
    const filtered = list.filter((n: any) => n.id !== id);
    localStorage.setItem('dbl_mock_newsletters', JSON.stringify(filtered));
    return filtered;
  },

  // --- INVOICES ---
  getInvoices: () => {
    return JSON.parse(localStorage.getItem('dbl_mock_invoices') || '[]');
  },
  createInvoice: (invoiceData: any) => {
    const list = demoStore.getInvoices();
    const newInvoice = {
      id: `inv-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...invoiceData
    };
    const updated = [newInvoice, ...list];
    localStorage.setItem('dbl_mock_invoices', JSON.stringify(updated));
    return updated;
  },
  updateInvoiceStatus: (id: string, status: string) => {
    const list = demoStore.getInvoices();
    const updated = list.map((inv: any) => inv.id === id ? { ...inv, status } : inv);
    localStorage.setItem('dbl_mock_invoices', JSON.stringify(updated));
    return updated;
  },
  deleteInvoice: (id: string) => {
    const list = demoStore.getInvoices();
    const filtered = list.filter((inv: any) => inv.id !== id);
    localStorage.setItem('dbl_mock_invoices', JSON.stringify(filtered));
    return filtered;
  },

  // --- QUOTES & CONTRACTS ---
  getQuotes: () => {
    return JSON.parse(localStorage.getItem('dbl_mock_quotes') || '[]');
  },
  createQuote: (quoteData: any) => {
    const list = demoStore.getQuotes();
    const newQuote = {
      id: `q-${Date.now()}`,
      created_at: new Date().toISOString(),
      ...quoteData
    };
    const updated = [newQuote, ...list];
    localStorage.setItem('dbl_mock_quotes', JSON.stringify(updated));
    return updated;
  },
  updateQuoteStatus: (id: string, status: string) => {
    const list = demoStore.getQuotes();
    const updated = list.map((q: any) => q.id === id ? { ...q, status } : q);
    localStorage.setItem('dbl_mock_quotes', JSON.stringify(updated));
    return updated;
  },
  signQuoteContract: (id: string, signatureName: string) => {
    const list = demoStore.getQuotes();
    const updated = list.map((q: any) => q.id === id ? {
      ...q,
      status: 'Signed',
      signature_name: signatureName,
      signed_at: new Date().toISOString()
    } : q);
    localStorage.setItem('dbl_mock_quotes', JSON.stringify(updated));
    return updated;
  },
  deleteQuote: (id: string) => {
    const list = demoStore.getQuotes();
    const filtered = list.filter((q: any) => q.id !== id);
    localStorage.setItem('dbl_mock_quotes', JSON.stringify(filtered));
    return filtered;
  }
};
