import { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Search, 
  Printer, 
  FileText, 
  Percent, 
  AlertCircle,
  X,
  CreditCard,
  CheckCircle2,
  FileCheck,
  PenTool,
  ShieldCheck
} from 'lucide-react';
import { isDemoMode, demoStore, supabase } from '../lib/supabase';

// Helper to format currency in Indian Rupees with proper Lakh/Crore digit grouping (en-IN)
const formatRupee = (val: number) => {
  return '₹' + Number(val).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

interface Invoice {
  id: string;
  invoice_number: string;
  client_name: string;
  client_email: string;
  client_company?: string;
  client_gstin?: string;
  issue_date: string;
  due_date: string;
  status: 'Draft' | 'Sent' | 'Paid' | 'Overdue';
  tax_rate: number;
  tax_type?: 'Exclusive' | 'Inclusive';
  discount: number;
  subtotal: number;
  total: number;
  notes?: string;
  created_at: string;
  items: InvoiceItem[];
}

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

interface Quote {
  id: string;
  quote_number: string;
  client_name: string;
  client_email: string;
  client_company?: string;
  client_gstin?: string;
  issue_date: string;
  valid_until: string;
  status: 'Draft' | 'Sent' | 'Approved' | 'Signed' | 'Invoiced';
  tax_rate: number;
  tax_type?: 'Exclusive' | 'Inclusive';
  discount: number;
  subtotal: number;
  total: number;
  notes?: string;
  signature_name?: string;
  signed_at?: string;
  created_at: string;
  items: QuoteItem[];
}

interface InvoicesProps {
  invoices: Invoice[];
  onInvoicesUpdated: (updated: Invoice[]) => void;
  quotes: Quote[];
  onQuotesUpdated: (updated: Quote[]) => void;
}

export default function Invoices({ 
  invoices, 
  onInvoicesUpdated,
  quotes,
  onQuotesUpdated
}: InvoicesProps) {
  // Navigation tabs
  const [activeSubTab, setActiveSubTab] = useState<'invoices' | 'quotes'>('invoices');
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  
  // Selection
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  
  // Creator Modals
  const [showInvoiceCreator, setShowInvoiceCreator] = useState(false);
  const [showQuoteCreator, setShowQuoteCreator] = useState(false);
  const [showSigningModal, setShowSigningModal] = useState(false);
  
  // --- INVOICE FORM STATE ---
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [clientGstin, setClientGstin] = useState('');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [taxRate, setTaxRate] = useState<number>(18);
  const [taxType, setTaxType] = useState<'Exclusive' | 'Inclusive'>('Exclusive');
  const [discount, setDiscount] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [invoiceItems, setInvoiceItems] = useState<Omit<InvoiceItem, 'id'>[]>([
    { description: '', quantity: 1, unit_price: 0, amount: 0 }
  ]);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  // --- QUOTE FORM STATE ---
  const [quoteNumber, setQuoteNumber] = useState('');
  const [qClientName, setQClientName] = useState('');
  const [qClientEmail, setQClientEmail] = useState('');
  const [qClientCompany, setQClientCompany] = useState('');
  const [qClientGstin, setQClientGstin] = useState('');
  const [qIssueDate, setQIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [qValidUntil, setQValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split('T')[0];
  });
  const [qTaxRate, setQTaxRate] = useState<number>(18);
  const [qTaxType, setQTaxType] = useState<'Exclusive' | 'Inclusive'>('Exclusive');
  const [qDiscount, setQDiscount] = useState<number>(0);
  const [qNotes, setQNotes] = useState('');
  const [quoteItems, setQuoteItems] = useState<Omit<QuoteItem, 'id'>[]>([
    { description: '', quantity: 1, unit_price: 0, amount: 0 }
  ]);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  // --- CONTRACT SIGNING MODAL STATE ---
  const [signerName, setSignerName] = useState('');
  const [signingAuthorized, setSigningAuthorized] = useState(false);
  const [signedStampType, setSignedStampType] = useState<'Standard' | 'Premium' | 'Enterprise'>('Standard');
  const [signingError, setSigningError] = useState<string | null>(null);

  // Sync internal filtering
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [filteredQuotes, setFilteredQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    // Reset search filter when switching tabs
    setStatusFilter('All');
    setSearchTerm('');
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab === 'invoices') {
      let result = [...invoices];
      if (statusFilter !== 'All') {
        result = result.filter(inv => inv.status === statusFilter);
      }
      if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        result = result.filter(inv => 
          inv.invoice_number.toLowerCase().includes(term) ||
          inv.client_name.toLowerCase().includes(term) ||
          (inv.client_company && inv.client_company.toLowerCase().includes(term))
        );
      }
      setFilteredInvoices(result);
      if (result.length > 0 && !selectedInvoice) {
        setSelectedInvoice(result[0]);
      }
    } else {
      let result = [...quotes];
      if (statusFilter !== 'All') {
        result = result.filter(q => q.status === statusFilter);
      }
      if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        result = result.filter(q => 
          q.quote_number.toLowerCase().includes(term) ||
          q.client_name.toLowerCase().includes(term) ||
          (q.client_company && q.client_company.toLowerCase().includes(term))
        );
      }
      setFilteredQuotes(result);
      if (result.length > 0 && !selectedQuote) {
        setSelectedQuote(result[0]);
      }
    }
  }, [invoices, quotes, activeSubTab, statusFilter, searchTerm]);

  // Derived Invoice Calculations
  const invoiceSubtotal = invoiceItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const invoiceTaxableAmount = Math.max(0, invoiceSubtotal - discount);
  const invoiceTotal = taxType === 'Inclusive'
    ? invoiceTaxableAmount
    : Math.max(0, invoiceTaxableAmount * (1 + taxRate / 100));

  // Derived Quote Calculations
  const quoteSubtotal = quoteItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const quoteTaxableAmount = Math.max(0, quoteSubtotal - qDiscount);
  const quoteTotal = qTaxType === 'Inclusive'
    ? quoteTaxableAmount
    : Math.max(0, quoteTaxableAmount * (1 + qTaxRate / 100));

  // Auto-generate invoice numbers
  useEffect(() => {
    if (showInvoiceCreator) {
      const year = new Date().getFullYear();
      const count = invoices.length + 1;
      const formattedNum = `INV-${year}-${String(count).padStart(3, '0')}`;
      setInvoiceNumber(formattedNum);
    }
  }, [showInvoiceCreator, invoices]);

  // Auto-generate quote numbers
  useEffect(() => {
    if (showQuoteCreator) {
      const year = new Date().getFullYear();
      const count = quotes.length + 1;
      const formattedNum = `QT-${year}-${String(count).padStart(3, '0')}`;
      setQuoteNumber(formattedNum);
    }
  }, [showQuoteCreator, quotes]);

  // Reset form states
  const resetInvoiceForm = () => {
    setClientName('');
    setClientEmail('');
    setClientCompany('');
    setClientGstin('');
    setTaxRate(18);
    setTaxType('Exclusive');
    setDiscount(0);
    setNotes('');
    setInvoiceItems([{ description: '', quantity: 1, unit_price: 0, amount: 0 }]);
    setInvoiceError(null);
  };

  const resetQuoteForm = () => {
    setQClientName('');
    setQClientEmail('');
    setQClientCompany('');
    setQClientGstin('');
    setQTaxRate(18);
    setQTaxType('Exclusive');
    setQDiscount(0);
    setQNotes('');
    setQuoteItems([{ description: '', quantity: 1, unit_price: 0, amount: 0 }]);
    setQuoteError(null);
  };

  // --- INVOICE ACTIONS ---
  const handleAddInvoiceItemRow = () => {
    setInvoiceItems([...invoiceItems, { description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  };

  const handleRemoveInvoiceItemRow = (index: number) => {
    if (invoiceItems.length === 1) return;
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleUpdateInvoiceItem = (index: number, field: string, val: string | number) => {
    const updated = invoiceItems.map((item, i) => {
      if (i === index) {
        const newItem = { ...item, [field]: val };
        const qty = field === 'quantity' ? Number(val) : newItem.quantity;
        const price = field === 'unit_price' ? Number(val) : newItem.unit_price;
        newItem.amount = qty * price;
        return newItem;
      }
      return item;
    });
    setInvoiceItems(updated);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceError(null);

    if (!invoiceNumber || !clientName || !clientEmail) {
      setInvoiceError('Please fulfill required client and metadata fields.');
      return;
    }
    if (invoiceItems.some(item => !item.description || item.unit_price <= 0)) {
      setInvoiceError('All line item entries must have a description and price.');
      return;
    }

    const payload = {
      invoice_number: invoiceNumber,
      client_name: clientName,
      client_email: clientEmail,
      client_company: clientCompany || null,
      client_gstin: clientGstin || null,
      issue_date: issueDate,
      due_date: dueDate,
      status: 'Draft',
      tax_rate: Number(taxRate),
      tax_type: taxType,
      discount: Number(discount),
      subtotal: invoiceSubtotal,
      total: invoiceTotal,
      notes: notes || null,
      items: invoiceItems.map(item => ({
        ...item,
        id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
      }))
    };

    if (isDemoMode) {
      const updated = demoStore.createInvoice(payload);
      onInvoicesUpdated(updated);
      setShowInvoiceCreator(false);
      resetInvoiceForm();
      if (updated.length > 0) setSelectedInvoice(updated[0]);
    } else {
      try {
        let invoiceData: any = null;
        let dbErr: any = null;
        
        // 1. Try insert with BOTH tax_type and client_gstin
        const res = await supabase
          .from('invoices')
          .insert([{
            invoice_number: payload.invoice_number,
            client_name: payload.client_name,
            client_email: payload.client_email,
            client_company: payload.client_company,
            client_gstin: payload.client_gstin,
            issue_date: payload.issue_date,
            due_date: payload.due_date,
            status: payload.status,
            tax_rate: payload.tax_rate,
            tax_type: payload.tax_type,
            discount: payload.discount,
            subtotal: payload.subtotal,
            total: payload.total,
            notes: payload.notes
          }])
          .select();

        invoiceData = res.data;
        dbErr = res.error;

        // 2. Fallback if columns don't exist (code 42703)
        if (dbErr && dbErr.code === '42703') {
          console.warn('Supabase: client_gstin or tax_type columns missing. Retrying with tax_type only...');
          // Safe fallback: append client GSTIN to notes so it prints on PDF
          const fallbackNotes = payload.client_gstin 
            ? `Client GSTIN: ${payload.client_gstin}${payload.notes ? `\n\n${payload.notes}` : ''}`
            : payload.notes;

          const retryRes = await supabase
            .from('invoices')
            .insert([{
              invoice_number: payload.invoice_number,
              client_name: payload.client_name,
              client_email: payload.client_email,
              client_company: payload.client_company,
              issue_date: payload.issue_date,
              due_date: payload.due_date,
              status: payload.status,
              tax_rate: payload.tax_rate,
              tax_type: payload.tax_type,
              discount: payload.discount,
              subtotal: payload.subtotal,
              total: payload.total,
              notes: fallbackNotes
            }])
            .select();
          invoiceData = retryRes.data;
          dbErr = retryRes.error;

          // 3. Secondary fallback if tax_type is also missing
          if (dbErr && dbErr.code === '42703') {
            console.warn('Supabase: tax_type column also missing. Retrying with basic columns...');
            const retryBasic = await supabase
              .from('invoices')
              .insert([{
                invoice_number: payload.invoice_number,
                client_name: payload.client_name,
                client_email: payload.client_email,
                client_company: payload.client_company,
                issue_date: payload.issue_date,
                due_date: payload.due_date,
                status: payload.status,
                tax_rate: payload.tax_rate,
                discount: payload.discount,
                subtotal: payload.subtotal,
                total: payload.total,
                notes: fallbackNotes
              }])
              .select();
            invoiceData = retryBasic.data;
            dbErr = retryBasic.error;
          }
        }

        if (dbErr) throw dbErr;

        if (invoiceData) {
          const newInvoiceId = invoiceData[0].id;
          const itemsPayload = invoiceItems.map(item => ({
            invoice_id: newInvoiceId,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            amount: item.quantity * item.unit_price
          }));

          const { error: itemsError } = await supabase
            .from('invoice_items')
            .insert(itemsPayload);

          if (itemsError) throw itemsError;

          const completeNewInvoice = {
            ...invoiceData[0],
            client_gstin: payload.client_gstin,
            items: itemsPayload.map((item, idx) => ({ ...item, id: `inv-db-item-${idx}` }))
          };
          onInvoicesUpdated([completeNewInvoice, ...invoices]);
          setSelectedInvoice(completeNewInvoice);
          setShowInvoiceCreator(false);
          resetInvoiceForm();
        }
      } catch (err: any) {
        setInvoiceError(err.message || 'Failed to persist invoice to remote Supabase.');
      }
    }
  };

  const handleUpdateInvoiceStatus = async (id: string, newStatus: 'Draft' | 'Sent' | 'Paid' | 'Overdue') => {
    if (isDemoMode) {
      const updated = demoStore.updateInvoiceStatus(id, newStatus);
      onInvoicesUpdated(updated);
      if (selectedInvoice && selectedInvoice.id === id) {
        setSelectedInvoice({ ...selectedInvoice, status: newStatus });
      }
    } else {
      try {
        const { error } = await supabase
          .from('invoices')
          .update({ status: newStatus })
          .eq('id', id);
        if (error) throw error;
        const updated = invoices.map(inv => inv.id === id ? { ...inv, status: newStatus } : inv);
        onInvoicesUpdated(updated);
        if (selectedInvoice && selectedInvoice.id === id) {
          setSelectedInvoice({ ...selectedInvoice, status: newStatus });
        }
      } catch (err) {
        console.error('Failed to update invoice status in Supabase:', err);
      }
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!window.confirm('Delete this invoice entry permanently?')) return;

    if (isDemoMode) {
      const updated = demoStore.deleteInvoice(id);
      onInvoicesUpdated(updated);
      setSelectedInvoice(updated.length > 0 ? updated[0] : null);
    } else {
      try {
        const { error } = await supabase
          .from('invoices')
          .delete()
          .eq('id', id);
        if (error) throw error;
        const updated = invoices.filter(inv => inv.id !== id);
        onInvoicesUpdated(updated);
        setSelectedInvoice(updated.length > 0 ? updated[0] : null);
      } catch (err) {
        console.error('Failed to delete invoice from Supabase:', err);
      }
    }
  };

  // --- QUOTE ACTIONS ---
  const handleAddQuoteItemRow = () => {
    setQuoteItems([...quoteItems, { description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  };

  const handleRemoveQuoteItemRow = (index: number) => {
    if (quoteItems.length === 1) return;
    setQuoteItems(quoteItems.filter((_, i) => i !== index));
  };

  const handleUpdateQuoteItem = (index: number, field: string, val: string | number) => {
    const updated = quoteItems.map((item, i) => {
      if (i === index) {
        const newItem = { ...item, [field]: val };
        const qty = field === 'quantity' ? Number(val) : newItem.quantity;
        const price = field === 'unit_price' ? Number(val) : newItem.unit_price;
        newItem.amount = qty * price;
        return newItem;
      }
      return item;
    });
    setQuoteItems(updated);
  };

  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);

    if (!quoteNumber || !qClientName || !qClientEmail) {
      setQuoteError('Please fulfill required client and metadata fields.');
      return;
    }
    if (quoteItems.some(item => !item.description || item.unit_price <= 0)) {
      setQuoteError('All line item entries must have a description and price.');
      return;
    }

    const payload = {
      quote_number: quoteNumber,
      client_name: qClientName,
      client_email: qClientEmail,
      client_company: qClientCompany || null,
      client_gstin: qClientGstin || null,
      issue_date: qIssueDate,
      valid_until: qValidUntil,
      status: 'Draft',
      tax_rate: Number(qTaxRate),
      tax_type: qTaxType,
      discount: Number(qDiscount),
      subtotal: quoteSubtotal,
      total: quoteTotal,
      notes: qNotes || null,
      items: quoteItems.map(item => ({
        ...item,
        id: `qitem-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`
      }))
    };

    if (isDemoMode) {
      const updated = demoStore.createQuote(payload);
      onQuotesUpdated(updated);
      setShowQuoteCreator(false);
      resetQuoteForm();
      if (updated.length > 0) setSelectedQuote(updated[0]);
    } else {
      try {
        let qData: any = null;
        let dbErr: any = null;
        
        // 1. Try insert with BOTH tax_type and client_gstin
        const res = await supabase
          .from('quotes')
          .insert([{
            quote_number: payload.quote_number,
            client_name: payload.client_name,
            client_email: payload.client_email,
            client_company: payload.client_company,
            client_gstin: payload.client_gstin,
            issue_date: payload.issue_date,
            valid_until: payload.valid_until,
            status: payload.status,
            tax_rate: payload.tax_rate,
            tax_type: payload.tax_type,
            discount: payload.discount,
            subtotal: payload.subtotal,
            total: payload.total,
            notes: payload.notes
          }])
          .select();

        qData = res.data;
        dbErr = res.error;

        // 2. Fallback if columns don't exist (code 42703)
        if (dbErr && dbErr.code === '42703') {
          console.warn('Supabase: client_gstin or tax_type columns missing on table quotes. Retrying with tax_type only...');
          // Safe fallback: append client GSTIN to notes so it prints on PDF
          const fallbackNotes = payload.client_gstin 
            ? `Client GSTIN: ${payload.client_gstin}${payload.notes ? `\n\n${payload.notes}` : ''}`
            : payload.notes;

          const retryRes = await supabase
            .from('quotes')
            .insert([{
              quote_number: payload.quote_number,
              client_name: payload.client_name,
              client_email: payload.client_email,
              client_company: payload.client_company,
              issue_date: payload.issue_date,
              valid_until: payload.valid_until,
              status: payload.status,
              tax_rate: payload.tax_rate,
              tax_type: payload.tax_type,
              discount: payload.discount,
              subtotal: payload.subtotal,
              total: payload.total,
              notes: fallbackNotes
            }])
            .select();
          qData = retryRes.data;
          dbErr = retryRes.error;

          // 3. Secondary fallback if tax_type is also missing
          if (dbErr && dbErr.code === '42703') {
            console.warn('Supabase: tax_type column also missing on table quotes. Retrying with basic columns...');
            const retryBasic = await supabase
              .from('quotes')
              .insert([{
                quote_number: payload.quote_number,
                client_name: payload.client_name,
                client_email: payload.client_email,
                client_company: payload.client_company,
                issue_date: payload.issue_date,
                valid_until: payload.valid_until,
                status: payload.status,
                tax_rate: payload.tax_rate,
                discount: payload.discount,
                subtotal: payload.subtotal,
                total: payload.total,
                notes: fallbackNotes
              }])
              .select();
            qData = retryBasic.data;
            dbErr = retryBasic.error;
          }
        }

        if (dbErr) throw dbErr;

        if (qData) {
          const newQuoteId = qData[0].id;
          const itemsPayload = quoteItems.map(item => ({
            quote_id: newQuoteId,
            description: item.description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            amount: item.quantity * item.unit_price
          }));

          const { error: itemsError } = await supabase
            .from('quote_items')
            .insert(itemsPayload);

          if (itemsError) throw itemsError;

          const completeNewQuote = {
            ...qData[0],
            client_gstin: payload.client_gstin,
            items: itemsPayload.map((item, idx) => ({ ...item, id: `q-db-item-${idx}` }))
          };
          onQuotesUpdated([completeNewQuote, ...quotes]);
          setSelectedQuote(completeNewQuote);
          setShowQuoteCreator(false);
          resetQuoteForm();
        }
      } catch (err: any) {
        setQuoteError(err.message || 'Failed to persist Quote to remote Supabase.');
      }
    }
  };

  const handleUpdateQuoteStatus = async (id: string, newStatus: 'Draft' | 'Sent' | 'Approved' | 'Signed' | 'Invoiced') => {
    if (isDemoMode) {
      const updated = demoStore.updateQuoteStatus(id, newStatus);
      onQuotesUpdated(updated);
      if (selectedQuote && selectedQuote.id === id) {
        setSelectedQuote({ ...selectedQuote, status: newStatus });
      }
    } else {
      try {
        const { error } = await supabase
          .from('quotes')
          .update({ status: newStatus })
          .eq('id', id);
        if (error) throw error;
        const updated = quotes.map(q => q.id === id ? { ...q, status: newStatus } : q);
        onQuotesUpdated(updated);
        if (selectedQuote && selectedQuote.id === id) {
          setSelectedQuote({ ...selectedQuote, status: newStatus });
        }
      } catch (err) {
        console.error('Failed to update quote status in Supabase:', err);
      }
    }
  };

  const handleDeleteQuote = async (id: string) => {
    if (!window.confirm('Delete this quote record permanently?')) return;

    if (isDemoMode) {
      const updated = demoStore.deleteQuote(id);
      onQuotesUpdated(updated);
      setSelectedQuote(updated.length > 0 ? updated[0] : null);
    } else {
      try {
        const { error } = await supabase
          .from('quotes')
          .delete()
          .eq('id', id);
        if (error) throw error;
        const updated = quotes.filter(q => q.id !== id);
        onQuotesUpdated(updated);
        setSelectedQuote(updated.length > 0 ? updated[0] : null);
      } catch (err) {
        console.error('Failed to delete quote from Supabase:', err);
      }
    }
  };

  // --- CONTRACT SIGNING LOGIC ---
  const handleOpenSigningModal = () => {
    if (!selectedQuote) return;
    setSignerName(selectedQuote.client_name);
    setSigningAuthorized(false);
    setSigningError(null);
    setShowSigningModal(true);
  };

  const handleConfirmContractSignature = async () => {
    if (!selectedQuote) return;
    if (!signerName.trim()) {
      setSigningError('Please fill in the authorized signee name.');
      return;
    }
    if (!signingAuthorized) {
      setSigningError('You must check the authorization validation statement to legally sign.');
      return;
    }

    if (isDemoMode) {
      const updated = demoStore.signQuoteContract(selectedQuote.id, signerName) as Quote[];
      onQuotesUpdated(updated);
      setShowSigningModal(false);
      const matched = updated.find(q => q.id === selectedQuote.id) as Quote;
      if (matched) setSelectedQuote(matched);
    } else {
      try {
        const payload = {
          status: 'Signed' as const,
          signature_name: signerName,
          signed_at: new Date().toISOString()
        };
        const { error } = await supabase
          .from('quotes')
          .update(payload)
          .eq('id', selectedQuote.id);

        if (error) throw error;

        const updated = quotes.map(q => q.id === selectedQuote.id ? {
          ...q,
          ...payload
        } as Quote : q) as Quote[];
        onQuotesUpdated(updated);
        setShowSigningModal(false);
        const matched = updated.find(q => q.id === selectedQuote.id) as Quote;
        if (matched) setSelectedQuote(matched);
      } catch (err: any) {
        setSigningError(err.message || 'Failed to store signature details on Supabase.');
      }
    }
  };

  // --- CONVERT SIGNED QUOTE TO INVOICE ---
  const handleConvertQuoteToInvoice = (quote: Quote) => {
    // Populate invoice form state with quote values
    setClientName(quote.client_name);
    setClientEmail(quote.client_email);
    setClientCompany(quote.client_company || '');
    setClientGstin(quote.client_gstin || '');
    setTaxRate(quote.tax_rate);
    setTaxType(quote.tax_type || 'Exclusive');
    setDiscount(quote.discount);
    setNotes(quote.notes ? `Converted from Quote #${quote.quote_number}. Expiry terms apply.\n\n${quote.notes}` : `Converted from Quote #${quote.quote_number}. Expiry terms apply.`);
    
    // Copy quote line items
    setInvoiceItems(quote.items.map(item => ({
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      amount: item.amount
    })));

    // Open creator, close options
    setShowInvoiceCreator(true);
    
    // Mark Quote as Invoiced in backend
    handleUpdateQuoteStatus(quote.id, 'Invoiced');
    
    // Jump subtab to invoices list automatically
    setActiveSubTab('invoices');
  };

  return (
    <div className="space-y-8 select-text">
      {/* Top Banner Control Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <div>
          <h1 className="text-4xl font-serif font-bold text-brown dark:text-cream leading-tight flex items-center gap-2">
            Billing & Quoting Engine
          </h1>
          <p className="text-sm text-brown/60 dark:text-white/50 mt-1.5 font-medium">
            Draft quotes, review legally signed contract agreements, and compile active invoice ledgers (Zoho Books workflow).
          </p>
        </div>
        
        {activeSubTab === 'invoices' ? (
          <button
            onClick={() => setShowInvoiceCreator(true)}
            className="flex items-center gap-2 py-3.5 px-5 rounded-2xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer shrink-0"
          >
            <Plus size={15} />
            Create Invoice
          </button>
        ) : (
          <button
            onClick={() => setShowQuoteCreator(true)}
            className="flex items-center gap-2 py-3.5 px-5 rounded-2xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer shrink-0"
          >
            <Plus size={15} />
            Create Service Quote
          </button>
        )}
      </div>

      {/* Primary Sub-Tabs Navigation (Hidden when printing) */}
      <div className="flex gap-4 border-b border-brown/8 dark:border-white/10 pb-1.5 no-print">
        <button
          onClick={() => setActiveSubTab('invoices')}
          className={`pb-2 text-sm font-bold tracking-wider uppercase border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'invoices' 
              ? 'border-brown text-brown dark:border-orange dark:text-cream' 
              : 'border-transparent text-brown/45 dark:text-white/40 hover:text-brown dark:hover:text-cream'
          }`}
        >
          <CreditCard size={15} />
          Invoices ({invoices.length})
        </button>
        <button
          onClick={() => setActiveSubTab('quotes')}
          className={`pb-2 text-sm font-bold tracking-wider uppercase border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'quotes' 
              ? 'border-brown text-brown dark:border-orange dark:text-cream' 
              : 'border-transparent text-brown/45 dark:text-white/40 hover:text-brown dark:hover:text-cream'
          }`}
        >
          <FileText size={15} />
          Quotes & Contracts ({quotes.length})
        </button>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LEFT SIDE: List Card Panel (1 column, Hidden when printing) */}
        <div className="lg:col-span-1 space-y-4 no-print">
          
          {/* Searching and Status Filtering tab bar */}
          <div className="bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm space-y-3">
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-brown/40 dark:text-white/40">
                <Search size={14} />
              </div>
              <input
                type="text"
                placeholder={activeSubTab === 'invoices' ? "Search invoices, clients..." : "Search quotes, clients..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-9 pr-3 py-2 rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 text-brown dark:text-cream text-xs placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange transition-all"
              />
            </div>
            
            <div className="flex gap-1 overflow-x-auto pb-0.5">
              {activeSubTab === 'invoices' ? (
                (['All', 'Draft', 'Sent', 'Paid', 'Overdue'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`
                      px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all shrink-0
                      ${statusFilter === tab
                        ? 'bg-brown text-cream dark:bg-orange' 
                        : 'text-brown/70 dark:text-white/70 hover:bg-brown/5 dark:hover:bg-white/5'
                      }
                    `}
                  >
                    {tab}
                  </button>
                ))
              ) : (
                (['All', 'Draft', 'Sent', 'Approved', 'Signed', 'Invoiced'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`
                      px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all shrink-0
                      ${statusFilter === tab
                        ? 'bg-brown text-cream dark:bg-orange' 
                        : 'text-brown/70 dark:text-white/70 hover:bg-brown/5 dark:hover:bg-white/5'
                      }
                    `}
                  >
                    {tab}
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Cards Scroll Container */}
          <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
            {activeSubTab === 'invoices' ? (
              // --- INVOICES RENDER LIST ---
              filteredInvoices.length === 0 ? (
                <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 p-8 rounded-2xl text-center text-brown/45 dark:text-white/45 text-xs font-semibold">
                  No invoices listed under this query.
                </div>
              ) : (
                filteredInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => setSelectedInvoice(inv)}
                    className={`
                      bg-white/60 dark:bg-white/5 border rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3 cursor-pointer transition-all hover:border-orange/20 hover:shadow-md
                      ${selectedInvoice?.id === inv.id ? 'border-orange dark:border-orange bg-orange/[0.01] dark:bg-orange/[0.01]' : 'border-brown/8 dark:border-white/10'}
                    `}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="font-mono text-[10px] font-bold text-orange select-all">{inv.invoice_number}</div>
                        <h4 className="font-bold text-brown dark:text-cream text-sm mt-1">{inv.client_name}</h4>
                        <p className="text-[10px] text-brown/50 dark:text-white/40 mt-0.5">{inv.client_company || 'Private Contract Client'}</p>
                      </div>
                      
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${
                        inv.status === 'Paid' ? 'bg-green-500/10 border-green-500/25 text-green-600 dark:text-green-400' :
                        inv.status === 'Sent' ? 'bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400' :
                        inv.status === 'Overdue' ? 'bg-red-500/10 border-red-500/25 text-red-600 dark:text-red-400' :
                        'bg-gray-500/10 border-gray-500/25 text-gray-600 dark:text-gray-400'
                      }`}>
                        {inv.status}
                      </span>
                    </div>

                    <div className="border-t border-brown/5 dark:border-white/5 pt-3 flex items-center justify-between text-xs mt-1">
                      <div className="text-[10px] text-brown/50 dark:text-white/40 font-medium">
                        Due: {new Date(inv.due_date).toLocaleDateString()}
                      </div>
                      <div className="font-bold text-brown dark:text-cream">
                        {formatRupee(inv.total)}
                      </div>
                    </div>
                  </div>
                ))
              )
            ) : (
              // --- QUOTES RENDER LIST ---
              filteredQuotes.length === 0 ? (
                <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 p-8 rounded-2xl text-center text-brown/45 dark:text-white/45 text-xs font-semibold">
                  No quotes/contracts found under this query.
                </div>
              ) : (
                filteredQuotes.map((q) => (
                  <div
                    key={q.id}
                    onClick={() => setSelectedQuote(q)}
                    className={`
                      bg-white/60 dark:bg-white/5 border rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3 cursor-pointer transition-all hover:border-orange/20 hover:shadow-md
                      ${selectedQuote?.id === q.id ? 'border-orange dark:border-orange bg-orange/[0.01] dark:bg-orange/[0.01]' : 'border-brown/8 dark:border-white/10'}
                    `}
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <div className="font-mono text-[10px] font-bold text-orange select-all">{q.quote_number}</div>
                        <h4 className="font-bold text-brown dark:text-cream text-sm mt-1">{q.client_name}</h4>
                        <p className="text-[10px] text-brown/50 dark:text-white/40 mt-0.5">{q.client_company || 'Private Client Proposal'}</p>
                      </div>
                      
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${
                        q.status === 'Signed' ? 'bg-green-600/10 border-green-600/20 text-green-600 dark:text-green-400' :
                        q.status === 'Approved' ? 'bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400' :
                        q.status === 'Sent' ? 'bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400' :
                        q.status === 'Invoiced' ? 'bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400' :
                        'bg-gray-500/10 border-gray-500/20 text-gray-600 dark:text-gray-400'
                      }`}>
                        {q.status}
                      </span>
                    </div>

                    <div className="border-t border-brown/5 dark:border-white/5 pt-3 flex items-center justify-between text-xs mt-1">
                      <div className="text-[10px] text-brown/50 dark:text-white/40 font-medium">
                        Expires: {new Date(q.valid_until).toLocaleDateString()}
                      </div>
                      <div className="font-bold text-brown dark:text-cream">
                        {formatRupee(q.total)}
                      </div>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* RIGHT SIDE: Visual Preview Panel (2 columns) */}
        <div className="lg:col-span-2 space-y-6 print-container">
          {activeSubTab === 'invoices' ? (
            // ==================== INVOICE DETAILS PANEL ====================
            selectedInvoice ? (
              <div className="space-y-6">
                
                {/* Visual control bar (Hidden during printing) */}
                <div className="bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm flex flex-wrap gap-4 items-center justify-between no-print">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-brown/40 dark:text-white/45 uppercase tracking-wider">Status Overwrite</span>
                    <select
                      value={selectedInvoice.status}
                      onChange={(e) => handleUpdateInvoiceStatus(selectedInvoice.id, e.target.value as any)}
                      className="text-xs font-bold rounded-lg border bg-white dark:bg-[#160B06] px-3 py-1.5 focus:outline-none transition-colors cursor-pointer"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => window.print()}
                      className="flex items-center gap-2 py-2 px-3.5 rounded-xl border border-brown/12 dark:border-white/10 hover:bg-brown/5 dark:hover:bg-white/5 text-brown dark:text-cream text-xs font-bold transition-all cursor-pointer"
                    >
                      <Printer size={14} />
                      Print / Export PDF
                    </button>
                    <button
                      onClick={() => handleDeleteInvoice(selectedInvoice.id)}
                      className="p-2 rounded-xl border border-red-500/10 text-red-500 hover:bg-red-500/5 transition-all cursor-pointer"
                      title="Delete Invoice"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Printable Invoice Page */}
                <div className="bg-white text-black p-8 sm:p-12 rounded-3xl shadow-lg border border-brown/8 space-y-8 relative overflow-hidden font-sans">
                  {/* Decorative Header Stripe */}
                  <div className="absolute top-0 inset-x-0 h-2.5 bg-brown no-print" />

                  {/* PDF Brand Block */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-black/10 pb-8">
                    <div className="space-y-2">
                      <div className="text-3xl font-serif font-bold text-brown tracking-tight">DBL AGENCY</div>
                      <div className="text-xs text-black/70 leading-relaxed font-semibold">
                        <span className="font-extrabold text-black">Digital Business Leads Info LLC</span><br />
                        High-Performance Outbound & SEO Strategy Sprint<br />
                        <span className="text-black/60 font-medium">Email:</span> billing@dblinfo.com | <span className="text-black/60 font-medium">Phone:</span> +91 98765 43210<br />
                        <span className="text-black/60 font-medium">GSTIN:</span> <span className="font-mono text-[11px] font-bold">27AAACD1234F1ZP</span>
                      </div>
                    </div>
                    
                    <div className="sm:text-right space-y-1">
                      <div className="text-[10px] font-bold text-orange uppercase tracking-wider leading-none mb-1">Tax Invoice Document</div>
                      <div className="text-3xl font-mono font-bold tracking-tight">{selectedInvoice.invoice_number}</div>
                      <div className="text-xs text-black/50 font-semibold">
                        Created: {new Date(selectedInvoice.issue_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Contact Blocks */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs leading-relaxed">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block mb-2">Billed Client Address</span>
                      <div className="text-sm font-extrabold">{selectedInvoice.client_name}</div>
                      {selectedInvoice.client_company && (
                        <div className="font-bold text-black/70 mt-0.5">{selectedInvoice.client_company}</div>
                      )}
                      <a href={`mailto:${selectedInvoice.client_email}`} className="text-black/60 hover:text-black mt-1 block">
                        {selectedInvoice.client_email}
                      </a>
                      {selectedInvoice.client_gstin && (
                        <div className="mt-1.5 font-semibold text-black/85">
                          Client GSTIN: <span className="font-mono font-bold text-[11px] tracking-wide text-orange">{selectedInvoice.client_gstin}</span>
                        </div>
                      )}
                    </div>

                    <div className="sm:text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block mb-2">Payment Terms</span>
                      <div className="space-y-1">
                        <div><span className="text-black/50 font-medium">Issue Date:</span> <span className="font-bold">{new Date(selectedInvoice.issue_date).toLocaleDateString()}</span></div>
                        <div><span className="text-black/50 font-medium">Due Date:</span> <span className="font-bold text-orange">{new Date(selectedInvoice.due_date).toLocaleDateString()}</span></div>
                        <div>
                          <span className="text-black/50 font-medium">Invoice Status:</span>{' '}
                          <span className="font-extrabold uppercase">{selectedInvoice.status}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border-t border-black/10 pt-4 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-black/10 text-black/40 font-bold uppercase tracking-wider">
                          <th className="pb-3 font-bold">Line Items & Service Descriptions</th>
                          <th className="pb-3 pr-4 font-bold text-center">Qty</th>
                          <th className="pb-3 pr-4 font-bold text-right">Unit Price</th>
                          <th className="pb-3 font-bold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5">
                        {selectedInvoice.items && selectedInvoice.items.map((item, idx) => (
                          <tr key={item.id || idx}>
                            <td className="py-4 pr-4">
                              <div className="font-bold text-black text-sm">{item.description}</div>
                            </td>
                            <td className="py-4 pr-4 text-center font-semibold text-black/80">{item.quantity}</td>
                            <td className="py-4 pr-4 text-right font-semibold text-black/80">{formatRupee(item.unit_price)}</td>
                            <td className="py-4 text-right font-bold">{formatRupee(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pricing Summaries */}
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-8 border-t border-black/10 pt-6">
                    <div className="sm:col-span-3 text-xs text-black/60 leading-relaxed font-medium">
                      {selectedInvoice.notes && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block">Special Terms & Notes</span>
                          <p className="whitespace-pre-wrap">{selectedInvoice.notes}</p>
                        </div>
                      )}
                    </div>                     <div className="sm:col-span-2 text-xs space-y-2.5">
                      {(() => {
                        const isInvoiceGstInclusive = selectedInvoice.tax_type === 'Inclusive';
                        const invoiceTaxRate = Number(selectedInvoice.tax_rate) || 0;
                        const invoiceDiscount = Number(selectedInvoice.discount) || 0;
                        const invoiceSub = Number(selectedInvoice.subtotal) || 0;
                        const invoiceTaxableVal = isInvoiceGstInclusive 
                          ? (invoiceSub - invoiceDiscount) / (1 + invoiceTaxRate / 100)
                          : (invoiceSub - invoiceDiscount);
                        const invoiceGstAmount = isInvoiceGstInclusive
                          ? (invoiceSub - invoiceDiscount) - invoiceTaxableVal
                          : invoiceTaxableVal * (invoiceTaxRate / 100);

                        return (
                          <>
                            <div className="flex justify-between font-semibold">
                              <span className="text-black/55">
                                {isInvoiceGstInclusive ? 'Base Taxable Subtotal:' : 'Line Items Subtotal:'}
                              </span>
                              <span className="text-black">
                                {formatRupee(isInvoiceGstInclusive ? invoiceTaxableVal : invoiceSub)}
                              </span>
                            </div>

                            {invoiceDiscount > 0 && (
                              <div className="flex justify-between font-semibold text-red-600">
                                <span className="text-black/55">Campaign Discount:</span>
                                <span>-{formatRupee(invoiceDiscount)}</span>
                              </div>
                            )}

                            {invoiceTaxRate > 0 && (
                              <>
                                <div className="flex justify-between font-semibold text-black/75">
                                  <span className="text-black/55">CGST ({invoiceTaxRate / 2}%):</span>
                                  <span>
                                    {formatRupee(invoiceGstAmount / 2)}
                                    {isInvoiceGstInclusive && <span className="text-[10px] text-black/40 font-normal ml-1">(Included)</span>}
                                  </span>
                                </div>
                                <div className="flex justify-between font-semibold text-black/75">
                                  <span className="text-black/55">SGST ({invoiceTaxRate / 2}%):</span>
                                  <span>
                                    {formatRupee(invoiceGstAmount / 2)}
                                    {isInvoiceGstInclusive && <span className="text-[10px] text-black/40 font-normal ml-1">(Included)</span>}
                                  </span>
                                </div>
                              </>
                            )}

                            <div className="flex justify-between border-t border-black/10 pt-3 text-sm font-extrabold text-black">
                              <span>Total Balance Due:</span>
                              <span className="text-lg">{formatRupee(selectedInvoice.total)}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="border-t border-black/5 pt-6 text-[10px] text-black/40 text-center font-medium">
                    ✦ Thank you for your continued partnership with DBL Agency. Payments are due within terms listed above.
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-16 text-center text-brown/40 dark:text-white/40 text-xs font-medium space-y-2 no-print">
                <FileText size={28} className="mx-auto text-brown/20 dark:text-white/10" />
                <div>Select an active invoice card from the left panel to load the rendering engine.</div>
              </div>
            )
          ) : (
            // ==================== QUOTE & CONTRACT DETAILS PANEL ====================
            selectedQuote ? (
              <div className="space-y-6">
                
                {/* Visual control bar (Hidden during printing) */}
                <div className="bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm flex flex-wrap gap-4 items-center justify-between no-print">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-brown/40 dark:text-white/45 uppercase tracking-wider">Status Overwrite</span>
                    <select
                      value={selectedQuote.status}
                      onChange={(e) => handleUpdateQuoteStatus(selectedQuote.id, e.target.value as any)}
                      className="text-xs font-bold rounded-lg border bg-white dark:bg-[#160B06] px-3 py-1.5 focus:outline-none transition-colors cursor-pointer"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Approved">Approved</option>
                      <option value="Signed">Signed</option>
                      <option value="Invoiced">Invoiced</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Convert Signed Quote to Invoice Button */}
                    {(selectedQuote.status === 'Signed' || selectedQuote.status === 'Approved') && (
                      <button
                        onClick={() => handleConvertQuoteToInvoice(selectedQuote)}
                        className="flex items-center gap-2 py-2 px-3.5 rounded-xl bg-orange hover:bg-orange-lt text-cream text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <CreditCard size={14} />
                        Convert to Invoice
                      </button>
                    )}

                    {/* Sign Contract Trigger */}
                    {(selectedQuote.status === 'Sent' || selectedQuote.status === 'Draft') && (
                      <button
                        onClick={handleOpenSigningModal}
                        className="flex items-center gap-2 py-2 px-3.5 rounded-xl bg-brown text-cream dark:bg-white dark:text-brown hover:opacity-90 text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <PenTool size={14} />
                        Approve & Sign Contract
                      </button>
                    )}

                    <button
                      onClick={() => window.print()}
                      className="flex items-center gap-2 py-2 px-3.5 rounded-xl border border-brown/12 dark:border-white/10 hover:bg-brown/5 dark:hover:bg-white/5 text-brown dark:text-cream text-xs font-bold transition-all cursor-pointer"
                    >
                      <Printer size={14} />
                      Print Quote
                    </button>
                    <button
                      onClick={() => handleDeleteQuote(selectedQuote.id)}
                      className="p-2 rounded-xl border border-red-500/10 text-red-500 hover:bg-red-500/5 transition-all cursor-pointer"
                      title="Delete Quote"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Printable Quote Page */}
                <div className="bg-white text-black p-8 sm:p-12 rounded-3xl shadow-lg border border-brown/8 space-y-8 relative overflow-hidden font-sans">
                  {/* Decorative Header Stripe */}
                  <div className="absolute top-0 inset-x-0 h-2.5 bg-orange no-print" />

                  {/* Status Watermark for Invoiced Quotes */}
                  {selectedQuote.status === 'Invoiced' && (
                    <div className="absolute top-12 right-12 border-4 border-purple-500/40 text-purple-600/50 rounded-2xl px-6 py-2 uppercase font-sans text-xl font-black rotate-12 pointer-events-none select-none tracking-widest no-print">
                      Invoiced
                    </div>
                  )}

                  {/* Brand Block */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-6 border-b border-black/10 pb-8">
                    <div className="space-y-2">
                      <div className="text-3xl font-serif font-bold text-brown tracking-tight">DBL AGENCY</div>
                      <div className="text-xs text-black/70 leading-relaxed font-semibold">
                        <span className="font-extrabold text-black">Digital Business Leads Info LLC</span><br />
                        Project Estimates & Service Level Agreement<br />
                        <span className="text-black/60 font-medium">Email:</span> billing@dblinfo.com | <span className="text-black/60 font-medium">Phone:</span> +91 98765 43210<br />
                        <span className="text-black/60 font-medium">GSTIN:</span> <span className="font-mono text-[11px] font-bold">27AAACD1234F1ZP</span>
                      </div>
                    </div>
                    
                    <div className="sm:text-right space-y-1">
                      <div className="text-[10px] font-bold text-orange uppercase tracking-wider leading-none mb-1">Service Proposal & Quote</div>
                      <div className="text-3xl font-mono font-bold tracking-tight">{selectedQuote.quote_number}</div>
                      <div className="text-xs text-black/50 font-semibold">
                        Issued: {new Date(selectedQuote.issue_date).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Contact Blocks */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs leading-relaxed">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block mb-2">Prepared For Client</span>
                      <div className="text-sm font-extrabold">{selectedQuote.client_name}</div>
                      {selectedQuote.client_company && (
                        <div className="font-bold text-black/70 mt-0.5">{selectedQuote.client_company}</div>
                      )}
                      <a href={`mailto:${selectedQuote.client_email}`} className="text-black/60 hover:text-black mt-1 block">
                        {selectedQuote.client_email}
                      </a>
                      {selectedQuote.client_gstin && (
                        <div className="mt-1.5 font-semibold text-black/85">
                          Client GSTIN: <span className="font-mono font-bold text-[11px] tracking-wide text-orange">{selectedQuote.client_gstin}</span>
                        </div>
                      )}
                    </div>

                    <div className="sm:text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block mb-2">Estimate Terms</span>
                      <div className="space-y-1">
                        <div><span className="text-black/50 font-medium">Issue Date:</span> <span className="font-bold">{new Date(selectedQuote.issue_date).toLocaleDateString()}</span></div>
                        <div><span className="text-black/50 font-medium">Valid Until:</span> <span className="font-bold text-orange">{new Date(selectedQuote.valid_until).toLocaleDateString()}</span></div>
                        <div>
                          <span className="text-black/50 font-medium">Quote Status:</span>{' '}
                          <span className="font-extrabold uppercase text-orange">{selectedQuote.status}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <div className="border-t border-black/10 pt-4 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-black/10 text-black/40 font-bold uppercase tracking-wider">
                          <th className="pb-3 font-bold">Scope Description & Project Phase Deliverables</th>
                          <th className="pb-3 pr-4 font-bold text-center">Qty</th>
                          <th className="pb-3 pr-4 font-bold text-right">Unit Rate</th>
                          <th className="pb-3 font-bold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5">
                        {selectedQuote.items && selectedQuote.items.map((item, idx) => (
                          <tr key={item.id || idx}>
                            <td className="py-4 pr-4">
                              <div className="font-bold text-black text-sm">{item.description}</div>
                            </td>
                            <td className="py-4 pr-4 text-center font-semibold text-black/80">{item.quantity}</td>
                            <td className="py-4 pr-4 text-right font-semibold text-black/80">{formatRupee(item.unit_price)}</td>
                            <td className="py-4 text-right font-bold">{formatRupee(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pricing Summaries */}
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-8 border-t border-black/10 pt-6">
                    <div className="sm:col-span-3 text-xs text-black/60 leading-relaxed font-medium">
                      {selectedQuote.notes && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-black/40 block">Proposal Assumptions & Delivery Notes</span>
                          <p className="whitespace-pre-wrap">{selectedQuote.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-2 text-xs space-y-2.5">
                      {(() => {
                        const isQuoteGstInclusive = selectedQuote.tax_type === 'Inclusive';
                        const quoteTaxRate = Number(selectedQuote.tax_rate) || 0;
                        const quoteDiscount = Number(selectedQuote.discount) || 0;
                        const quoteSub = Number(selectedQuote.subtotal) || 0;
                        const quoteTaxableVal = isQuoteGstInclusive 
                          ? (quoteSub - quoteDiscount) / (1 + quoteTaxRate / 100)
                          : (quoteSub - quoteDiscount);
                        const quoteGstAmount = isQuoteGstInclusive
                          ? (quoteSub - quoteDiscount) - quoteTaxableVal
                          : quoteTaxableVal * (quoteTaxRate / 100);

                        return (
                          <>
                            <div className="flex justify-between font-semibold">
                              <span className="text-black/55">
                                {isQuoteGstInclusive ? 'Base Taxable Subtotal:' : 'Lines Subtotal:'}
                              </span>
                              <span className="text-black">
                                {formatRupee(isQuoteGstInclusive ? quoteTaxableVal : quoteSub)}
                              </span>
                            </div>

                            {quoteDiscount > 0 && (
                              <div className="flex justify-between font-semibold text-red-600">
                                <span className="text-black/55">Promotional Discount:</span>
                                <span>-{formatRupee(quoteDiscount)}</span>
                              </div>
                            )}

                            {quoteTaxRate > 0 && (
                              <>
                                <div className="flex justify-between font-semibold text-black/75">
                                  <span className="text-black/55">CGST ({quoteTaxRate / 2}%):</span>
                                  <span>
                                    {formatRupee(quoteGstAmount / 2)}
                                    {isQuoteGstInclusive && <span className="text-[10px] text-black/40 font-normal ml-1">(Included)</span>}
                                  </span>
                                </div>
                                <div className="flex justify-between font-semibold text-black/75">
                                  <span className="text-black/55">SGST ({quoteTaxRate / 2}%):</span>
                                  <span>
                                    {formatRupee(quoteGstAmount / 2)}
                                    {isQuoteGstInclusive && <span className="text-[10px] text-black/40 font-normal ml-1">(Included)</span>}
                                  </span>
                                </div>
                              </>
                            )}

                            <div className="flex justify-between border-t border-black/10 pt-3 text-sm font-extrabold text-black">
                              <span>Total Scope Cost:</span>
                              <span className="text-lg">{formatRupee(selectedQuote.total)}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Legally Binding Signed Signature Blocks */}
                  <div className="border-t border-black/10 pt-8 mt-4">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-black/40 mb-4">Mutual Agreement Signatures</h4>
                    
                    <div className="grid grid-cols-2 gap-8 text-xs font-sans">
                      {/* DBL Signature */}
                      <div className="border border-black/10 p-4 rounded-xl space-y-3 bg-black/[0.01]">
                        <div className="text-[9px] font-bold text-black/50 uppercase tracking-widest leading-none">Drafting Agency Partner</div>
                        <div className="h-10 flex items-center justify-center font-serif italic text-lg text-brown border-b border-black/15 select-none font-bold">
                          DBL Agency LLC
                        </div>
                        <div className="flex justify-between text-[9px] text-black/40">
                          <span>Signed Date: {new Date(selectedQuote.created_at).toLocaleDateString()}</span>
                          <span>Status: Authorized Partner</span>
                        </div>
                      </div>

                      {/* Client Signature */}
                      <div className="border border-black/10 p-4 rounded-xl space-y-3 relative overflow-hidden bg-black/[0.01]">
                        <div className="text-[9px] font-bold text-black/50 uppercase tracking-widest leading-none">Client Authorized Signee</div>
                        
                        {selectedQuote.status === 'Signed' || selectedQuote.status === 'Invoiced' ? (
                          <>
                            {/* Premium Signature Stamp Overlay */}
                            <div className="absolute top-1 right-2 border-2 border-green-500/30 text-green-600 rounded-lg px-2 py-0.5 text-[8px] uppercase tracking-widest font-black select-none pointer-events-none rotate-3">
                              Legally Signed
                            </div>

                            <div className="h-10 flex items-center justify-center font-serif italic text-lg text-black border-b border-black/15 select-all font-semibold">
                              {selectedQuote.signature_name}
                            </div>
                            <div className="flex justify-between text-[9px] text-black/40">
                              <span>Date: {selectedQuote.signed_at ? new Date(selectedQuote.signed_at).toLocaleDateString() : 'N/A'}</span>
                              <span>Method: Supabase E-Sign</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="h-10 flex items-center justify-center text-black/35 font-medium border-b border-dashed border-black/20 italic no-print select-none">
                              Awaiting signature approval
                            </div>
                            <div className="h-10 flex items-center justify-center text-black/35 font-medium border-b border-dashed border-black/20 italic print-only select-none">
                              Signature field
                            </div>
                            <div className="text-[9px] text-black/40 text-center mt-1 no-print">
                              <button
                                onClick={handleOpenSigningModal}
                                className="text-orange hover:underline font-bold uppercase tracking-wider cursor-pointer"
                              >
                                Sign Agreement Now
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-16 text-center text-brown/40 dark:text-white/40 text-xs font-medium space-y-2 no-print">
                <FileCheck size={28} className="mx-auto text-brown/20 dark:text-white/10" />
                <div>Select an active quote card from the left panel to load the visual contract e-signer.</div>
              </div>
            )
          )}
        </div>

      </div>

      {/* ==================== MODAL: INVOICE CREATOR FORM ==================== */}
      {showInvoiceCreator && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto no-print">
          <div 
            className="bg-cream dark:bg-[#120804] border border-brown/8 dark:border-white/15 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-brown/8 dark:border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-brown dark:text-cream">Invoice Formulation</h3>
                <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5">Create custom billing ledger records</p>
              </div>
              <button 
                onClick={() => {
                  setShowInvoiceCreator(false);
                  resetInvoiceForm();
                }}
                className="p-1.5 rounded-full bg-brown/5 dark:bg-white/5 text-brown/60 dark:text-white/40 hover:scale-105 transition-transform"
              >
                <X size={16} />
              </button>
            </div>

            {invoiceError && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{invoiceError}</span>
              </div>
            )}

            <form onSubmit={handleSaveInvoice} className="space-y-6 text-xs text-left">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="john@domain.com"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Company</label>
                  <input
                    type="text"
                    placeholder="Vance Media Ltd"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client GSTIN</label>
                  <input
                    type="text"
                    placeholder="e.g. 27AAAAA1111A1Z1"
                    value={clientGstin}
                    onChange={(e) => setClientGstin(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Invoice Number *</label>
                  <input
                    type="text"
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream font-mono text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60 text-orange">Due Date</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-3">
                <span className="block font-bold uppercase tracking-widest text-brown/50 dark:text-white/40 border-b border-brown/5 dark:border-white/5 pb-2">Line Items</span>
                <div className="space-y-3">
                  {invoiceItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-4 items-end bg-brown/[0.01] dark:bg-white/[0.01] p-3 rounded-xl border border-brown/5">
                      <div className="space-y-1 flex-1 w-full">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Item Description</label>
                        <input
                          type="text"
                          required
                          placeholder="consultation, sprint services description..."
                          value={item.description}
                          onChange={(e) => handleUpdateInvoiceItem(idx, 'description', e.target.value)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="space-y-1 w-full sm:w-20">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={(e) => handleUpdateInvoiceItem(idx, 'quantity', parseInt(e.target.value) || 0)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-center focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="space-y-1 w-full sm:w-32">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Unit Price (₹)</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={item.unit_price}
                          onChange={(e) => handleUpdateInvoiceItem(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-right font-medium focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="w-full sm:w-28 text-right pr-2 pb-2.5 font-bold">
                        <div className="text-[9px] font-bold uppercase text-brown/40 mb-1.5">Line Total</div>
                        {formatRupee(item.quantity * item.unit_price)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveInvoiceItemRow(idx)}
                        disabled={invoiceItems.length === 1}
                        className="p-2 rounded bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 disabled:opacity-30 cursor-pointer shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddInvoiceItemRow}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brown/15 hover:bg-brown/5 text-brown dark:text-cream dark:border-white/10 dark:hover:bg-white/5 font-semibold mt-2 cursor-pointer transition-colors"
                >
                  <Plus size={13} />
                  Add Line Item Row
                </button>
              </div>

              {/* Special Discounts and Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-brown/5 dark:border-white/5 pt-4">
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Special Terms & Notes</label>
                  <textarea
                    rows={4}
                    placeholder="Provide wire details, due terms, Phase specifications here..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>

                <div className="space-y-4 bg-brown/[0.01] dark:bg-white/[0.01] p-4 rounded-2xl border border-brown/8 dark:border-white/10">
                  <span className="block font-bold uppercase tracking-wider text-brown/50 dark:text-white/45">GST & Pricing Summary</span>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1">
                        <Percent size={10} /> GST Rate Slab
                      </label>
                      <select
                        value={taxRate}
                        onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                        className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream font-semibold focus:ring-1 focus:ring-orange focus:outline-none"
                      >
                        <option value="0" className="dark:bg-[#120804] dark:text-cream">0% (GST Exempt / SEZ)</option>
                        <option value="5" className="dark:bg-[#120804] dark:text-cream">5% GST</option>
                        <option value="12" className="dark:bg-[#120804] dark:text-cream">12% GST</option>
                        <option value="18" className="dark:bg-[#120804] dark:text-cream">18% GST (Standard)</option>
                        <option value="28" className="dark:bg-[#120804] dark:text-cream">28% GST</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1 font-sans">
                        Discount (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={discount}
                        onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                        className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-right font-semibold focus:ring-1 focus:ring-orange focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-2">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1">
                        GST Collection Mode
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Exclusive', 'Inclusive'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setTaxType(mode)}
                            className={`py-2 px-3 rounded-lg border text-[10px] font-bold cursor-pointer uppercase transition-all ${
                              taxType === mode
                                ? 'bg-brown text-cream border-brown dark:bg-orange dark:border-orange'
                                : 'bg-white/50 dark:bg-white/5 text-brown/60 dark:text-white/40 border-brown/10 dark:border-white/10 hover:bg-brown/5'
                            }`}
                          >
                            {mode === 'Exclusive' ? 'Exclusive (Add-on)' : 'Inclusive (Included)'}
                          </button>
                        ))}
                      </div>
                      <p className="text-[9px] text-brown/40 dark:text-white/30 mt-1">
                        {taxType === 'Exclusive' 
                          ? 'CGST + SGST will be added on top of base amount.' 
                          : 'CGST + SGST will be back-calculated from total amount.'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-brown/5 dark:border-white/5 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-brown/50 dark:text-white/40">
                        {taxType === 'Inclusive' ? 'Total (GST Inclusive):' : 'Line Items Subtotal:'}
                      </span>
                      <span className="text-brown dark:text-cream">{formatRupee(invoiceSubtotal)}</span>
                    </div>

                    {discount > 0 && (
                      <div className="flex justify-between font-semibold text-red-500">
                        <span>Campaign Discount:</span>
                        <span>-{formatRupee(discount)}</span>
                      </div>
                    )}

                    {taxRate > 0 && (
                      <>
                        {(() => {
                          const invoiceTaxableVal = taxType === 'Inclusive'
                            ? invoiceTaxableAmount / (1 + taxRate / 100)
                            : invoiceTaxableAmount;
                          const gstAmount = taxType === 'Inclusive'
                            ? invoiceTaxableAmount - invoiceTaxableVal
                            : invoiceTaxableAmount * (taxRate / 100);

                          return (
                            <>
                              <div className="flex justify-between font-semibold text-brown/70 dark:text-white/60">
                                <span>CGST ({taxRate / 2}%):</span>
                                <span>
                                  {formatRupee(gstAmount / 2)}
                                  {taxType === 'Inclusive' && <span className="text-[9px] font-normal opacity-50 ml-1">(Included)</span>}
                                </span>
                              </div>
                              <div className="flex justify-between font-semibold text-brown/70 dark:text-white/60">
                                <span>SGST ({taxRate / 2}%):</span>
                                <span>
                                  {formatRupee(gstAmount / 2)}
                                  {taxType === 'Inclusive' && <span className="text-[9px] font-normal opacity-50 ml-1">(Included)</span>}
                                </span>
                              </div>
                            </>
                          );
                        })()}
                      </>
                    )}

                    <div className="flex justify-between border-t border-brown/8 dark:border-white/10 pt-2 font-bold text-sm text-brown dark:text-cream">
                      <span>Total Balance Due:</span>
                      <span className="text-orange dark:text-orange-lt">{formatRupee(invoiceTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-brown/5 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setShowInvoiceCreator(false);
                    resetInvoiceForm();
                  }}
                  className="py-3 px-6 rounded-xl border border-brown/12 dark:border-white/10 text-brown dark:text-cream text-xs font-bold hover:bg-brown/5 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 py-3 px-6 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer"
                >
                  <CreditCard size={14} />
                  Draft & Save Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: QUOTE CREATOR FORM ==================== */}
      {showQuoteCreator && (
        <div className="fixed inset-0 z-50 bg-black/60 dark:bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto no-print">
          <div 
            className="bg-cream dark:bg-[#120804] border border-brown/8 dark:border-white/15 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-brown/8 dark:border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-brown dark:text-cream">Quote Formulation</h3>
                <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5">Create custom service estimate proposals</p>
              </div>
              <button 
                onClick={() => {
                  setShowQuoteCreator(false);
                  resetQuoteForm();
                }}
                className="p-1.5 rounded-full bg-brown/5 dark:bg-white/5 text-brown/60 dark:text-white/40 hover:scale-105 transition-transform"
              >
                <X size={16} />
              </button>
            </div>

            {quoteError && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{quoteError}</span>
              </div>
            )}

            <form onSubmit={handleSaveQuote} className="space-y-6 text-xs text-left">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={qClientName}
                    onChange={(e) => setQClientName(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="john@domain.com"
                    value={qClientEmail}
                    onChange={(e) => setQClientEmail(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client Company</label>
                  <input
                    type="text"
                    placeholder="Vance Media Ltd"
                    value={qClientCompany}
                    onChange={(e) => setQClientCompany(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Client GSTIN</label>
                  <input
                    type="text"
                    placeholder="e.g. 27AAAAA1111A1Z1"
                    value={qClientGstin}
                    onChange={(e) => setQClientGstin(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Quote Number *</label>
                  <input
                    type="text"
                    required
                    value={quoteNumber}
                    onChange={(e) => setQuoteNumber(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream font-mono text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={qIssueDate}
                    onChange={(e) => setQIssueDate(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60 text-orange">Valid Until Expiry</label>
                  <input
                    type="date"
                    required
                    value={qValidUntil}
                    onChange={(e) => setQValidUntil(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream text-xs focus:outline-none focus:ring-1 focus:ring-orange"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-3">
                <span className="block font-bold uppercase tracking-widest text-brown/50 dark:text-white/40 border-b border-brown/5 dark:border-white/5 pb-2">Quote Scope Items</span>
                <div className="space-y-3">
                  {quoteItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-4 items-end bg-brown/[0.01] dark:bg-white/[0.01] p-3 rounded-xl border border-brown/5">
                      <div className="space-y-1 flex-1 w-full">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Item / Scope Description</label>
                        <input
                          type="text"
                          required
                          placeholder="Project Phase deliverables..."
                          value={item.description}
                          onChange={(e) => handleUpdateQuoteItem(idx, 'description', e.target.value)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="space-y-1 w-full sm:w-20">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Quantity</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={(e) => handleUpdateQuoteItem(idx, 'quantity', parseInt(e.target.value) || 0)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-center focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="space-y-1 w-full sm:w-32">
                        <label className="block text-[9px] font-bold uppercase text-brown/50">Unit Price (₹)</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={item.unit_price}
                          onChange={(e) => handleUpdateQuoteItem(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                          className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-right font-medium focus:outline-none focus:ring-1 focus:ring-orange"
                        />
                      </div>
                      <div className="w-full sm:w-28 text-right pr-2 pb-2.5 font-bold">
                        <div className="text-[9px] font-bold uppercase text-brown/40 mb-1.5">Line Total</div>
                        {formatRupee(item.quantity * item.unit_price)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuoteItemRow(idx)}
                        disabled={quoteItems.length === 1}
                        className="p-2 rounded bg-red-500/10 text-red-500 hover:bg-red-500/20 active:scale-95 disabled:opacity-30 cursor-pointer shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddQuoteItemRow}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brown/15 hover:bg-brown/5 text-brown dark:text-cream dark:border-white/10 dark:hover:bg-white/5 font-semibold mt-2 cursor-pointer transition-colors"
                >
                  <Plus size={13} />
                  Add Line Item Row
                </button>
              </div>

              {/* Special Discounts and Notes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-brown/5 dark:border-white/5 pt-4">
                <div className="space-y-1.5">
                  <label className="block font-bold uppercase tracking-wider text-brown/60 dark:text-white/60">Proposal Assumptions & Delivery Notes</label>
                  <textarea
                    rows={4}
                    placeholder="Detail delivery cycles, wire assumptions, scope boundaries..."
                    value={qNotes}
                    onChange={(e) => setQNotes(e.target.value)}
                    className="block w-full rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 px-3.5 py-2.5 text-brown dark:text-cream placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                  />
                </div>

                <div className="space-y-4 bg-brown/[0.01] dark:bg-white/[0.01] p-4 rounded-2xl border border-brown/8 dark:border-white/10">
                  <span className="block font-bold uppercase tracking-wider text-brown/50 dark:text-white/45">GST & Pricing Summary</span>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1">
                        <Percent size={10} /> GST Rate Slab
                      </label>
                      <select
                        value={qTaxRate}
                        onChange={(e) => setQTaxRate(parseFloat(e.target.value) || 0)}
                        className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream font-semibold focus:ring-1 focus:ring-orange focus:outline-none"
                      >
                        <option value="0" className="dark:bg-[#120804] dark:text-cream">0% (GST Exempt / SEZ)</option>
                        <option value="5" className="dark:bg-[#120804] dark:text-cream">5% GST</option>
                        <option value="12" className="dark:bg-[#120804] dark:text-cream">12% GST</option>
                        <option value="18" className="dark:bg-[#120804] dark:text-cream">18% GST (Standard)</option>
                        <option value="28" className="dark:bg-[#120804] dark:text-cream">28% GST</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 col-span-2 sm:col-span-1">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1 font-sans">
                        Discount (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={qDiscount}
                        onChange={(e) => setQDiscount(parseFloat(e.target.value) || 0)}
                        className="block w-full rounded-lg border border-brown/15 bg-white/50 dark:bg-white/5 px-3 py-2 text-brown dark:text-cream text-right font-semibold focus:ring-1 focus:ring-orange focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5 col-span-2">
                      <label className="block text-[10px] font-bold text-brown/65 uppercase flex items-center gap-1">
                        GST Collection Mode
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['Exclusive', 'Inclusive'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setQTaxType(mode)}
                            className={`py-2 px-3 rounded-lg border text-[10px] font-bold cursor-pointer uppercase transition-all ${
                              qTaxType === mode
                                ? 'bg-brown text-cream border-brown dark:bg-orange dark:border-orange'
                                : 'bg-white/50 dark:bg-white/5 text-brown/60 dark:text-white/40 border-brown/10 dark:border-white/10 hover:bg-brown/5'
                            }`}
                          >
                            {mode === 'Exclusive' ? 'Exclusive (Add-on)' : 'Inclusive (Included)'}
                          </button>
                        ))}
                      </div>
                      <p className="text-[9px] text-brown/40 dark:text-white/30 mt-1">
                        {qTaxType === 'Exclusive' 
                          ? 'CGST + SGST will be added on top of base amount.' 
                          : 'CGST + SGST will be back-calculated from total amount.'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-brown/5 dark:border-white/5 pt-3 space-y-2 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-brown/50 dark:text-white/40">
                        {qTaxType === 'Inclusive' ? 'Total (GST Inclusive):' : 'Lines Subtotal:'}
                      </span>
                      <span className="text-brown dark:text-cream">{formatRupee(quoteSubtotal)}</span>
                    </div>

                    {qDiscount > 0 && (
                      <div className="flex justify-between font-semibold text-red-500">
                        <span>Promotional Discount:</span>
                        <span>-{formatRupee(qDiscount)}</span>
                      </div>
                    )}

                    {qTaxRate > 0 && (
                      <>
                        {(() => {
                          const quoteTaxableVal = qTaxType === 'Inclusive'
                            ? quoteTaxableAmount / (1 + qTaxRate / 100)
                            : quoteTaxableAmount;
                          const gstAmount = qTaxType === 'Inclusive'
                            ? quoteTaxableAmount - quoteTaxableVal
                            : quoteTaxableAmount * (qTaxRate / 100);

                          return (
                            <>
                              <div className="flex justify-between font-semibold text-brown/70 dark:text-white/60">
                                <span>CGST ({qTaxRate / 2}%):</span>
                                <span>
                                  {formatRupee(gstAmount / 2)}
                                  {qTaxType === 'Inclusive' && <span className="text-[9px] font-normal opacity-50 ml-1">(Included)</span>}
                                </span>
                              </div>
                              <div className="flex justify-between font-semibold text-brown/70 dark:text-white/60">
                                <span>SGST ({qTaxRate / 2}%):</span>
                                <span>
                                  {formatRupee(gstAmount / 2)}
                                  {qTaxType === 'Inclusive' && <span className="text-[9px] font-normal opacity-50 ml-1">(Included)</span>}
                                </span>
                              </div>
                            </>
                          );
                        })()}
                      </>
                    )}

                    <div className="flex justify-between border-t border-brown/8 dark:border-white/10 pt-2 font-bold text-sm text-brown dark:text-cream">
                      <span>Total Scope Cost:</span>
                      <span className="text-orange dark:text-orange-lt">{formatRupee(quoteTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-brown/5 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => {
                    setShowQuoteCreator(false);
                    resetQuoteForm();
                  }}
                  className="py-3 px-6 rounded-xl border border-brown/12 dark:border-white/10 text-brown dark:text-cream text-xs font-bold hover:bg-brown/5 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 py-3 px-6 rounded-xl text-xs font-bold text-cream bg-brown hover:bg-brown-lt dark:bg-orange dark:hover:bg-orange-lt shadow-md active:scale-98 transition-all cursor-pointer"
                >
                  <FileText size={14} />
                  Draft & Save Quote
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== INTERACTIVE E-SIGNING CONTRACT MODAL ==================== */}
      {showSigningModal && selectedQuote && (
        <div className="fixed inset-0 z-50 bg-black/75 dark:bg-black/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto no-print">
          <div 
            className="bg-cream dark:bg-[#150B06] border border-brown/10 dark:border-white/20 rounded-3xl max-w-2xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-brown/5 pb-4">
              <div>
                <h3 className="text-xl font-serif font-bold text-brown dark:text-cream flex items-center gap-2">
                  <PenTool size={20} className="text-orange" />
                  Client Service Level Contract E-Signer
                </h3>
                <p className="text-xs text-brown/50 dark:text-white/40 mt-1">Legally accept and sign service proposal #{selectedQuote.quote_number}</p>
              </div>
              <button 
                onClick={() => setShowSigningModal(false)}
                className="p-1 rounded-full bg-brown/5 text-brown/50 dark:text-white/40 hover:scale-105"
              >
                <X size={16} />
              </button>
            </div>

            {signingError && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                <span>{signingError}</span>
              </div>
            )}

            {/* Legal Agreement Wording */}
            <div className="bg-white/60 dark:bg-white/5 border border-brown/10 dark:border-white/10 p-4 rounded-2xl text-[11px] leading-relaxed text-brown/85 dark:text-white/80 max-h-[160px] overflow-y-auto space-y-3 font-sans">
              <p className="font-bold">SECTION 1: SERVICE PROPOSAL ACCEPTANCE</p>
              <p>
                By providing an electronic signature below, the Client ("Accepting Signee") formally accepts the scope of delivery, task items, rate details, and payment structures outlined in Quote <strong>#{selectedQuote.quote_number}</strong>.
              </p>
              <p>
                The Drafting Agency ("DBL Agency LLC") agrees to dispatch project resources and coordinate deliverables for <strong>{selectedQuote.client_name}</strong> immediately upon contract finalization.
              </p>
              <p className="font-bold">SECTION 2: AUTOMATIC INVOICING TRIGGER</p>
              <p>
                This agreement serves as a binding statement of intent. The drafting agency is authorized to automatically compile these deliverables and transition this proposal into an active Tax Invoice upon signature. Payment is due in accordance with the standard terms.
              </p>
            </div>

            <div className="space-y-4 text-xs font-medium">
              {/* Authorized Signee Name */}
              <div className="space-y-1.5">
                <label className="block font-bold uppercase tracking-wider text-brown/65 dark:text-white/60">
                  Authorized Client Signee Name
                </label>
                <input
                  type="text"
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="block w-full rounded-xl border border-brown/15 bg-white/50 px-3.5 py-2.5 text-brown dark:text-white focus:outline-none focus:ring-1 focus:ring-orange text-xs"
                />
              </div>

              {/* Stamp Style Option */}
              <div className="space-y-1.5">
                <label className="block font-bold uppercase tracking-wider text-brown/65 dark:text-white/60">
                  Signature Font Display Style
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Standard', 'Premium', 'Enterprise'] as const).map(stamp => (
                    <button
                      key={stamp}
                      type="button"
                      onClick={() => setSignedStampType(stamp)}
                      className={`py-2 px-3 rounded-xl border text-[10px] font-bold cursor-pointer uppercase transition-colors ${
                        signedStampType === stamp 
                          ? 'bg-brown text-cream border-brown dark:bg-orange dark:border-orange' 
                          : 'bg-white/50 dark:bg-white/5 text-brown/60 dark:text-white/40 border-brown/10 dark:border-white/10 hover:bg-brown/5'
                      }`}
                    >
                      {stamp} Style
                    </button>
                  ))}
                </div>
              </div>

              {/* Premium Digital Signature Block Rendering */}
              <div className="space-y-1.5">
                <label className="block font-bold uppercase tracking-wider text-brown/65 dark:text-white/60">
                  E-Signature Stamp Preview
                </label>
                <div className="h-24 bg-white border border-brown/12 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden select-none p-4">
                  <div className="absolute top-1 right-2 text-[8px] font-mono text-black/25 uppercase font-bold tracking-widest">
                    SECURE SEC-7193-SIGN
                  </div>
                  <div className={`text-3xl text-black ${
                    signedStampType === 'Standard' ? 'font-serif italic font-semibold' : 
                    signedStampType === 'Premium' ? 'font-serif italic font-extrabold tracking-wide' : 
                    'font-serif italic tracking-widest'
                  }`}>
                    {signerName || 'Signature Placeholder'}
                  </div>
                  <div className="text-[9px] text-green-600 mt-2 font-bold flex items-center gap-1.5">
                    <ShieldCheck size={11} />
                    Verified E-Signature Stamp active
                  </div>
                </div>
              </div>

              {/* Verification Statement tick box */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-orange/5 border border-orange/15 cursor-pointer">
                <input
                  type="checkbox"
                  checked={signingAuthorized}
                  onChange={(e) => setSigningAuthorized(e.target.checked)}
                  className="mt-0.5 rounded text-orange focus:ring-orange cursor-pointer"
                />
                <span className="text-[10px] text-brown/75 dark:text-cream/90 font-semibold leading-relaxed">
                  I formally declare under penalty of perjury that I am authorized to bind the client <strong>{selectedQuote.client_company || selectedQuote.client_name}</strong> to the terms of this service contract and execute this agreement.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-brown/5">
              <button
                type="button"
                onClick={() => setShowSigningModal(false)}
                className="py-3 px-6 rounded-xl border border-brown/12 dark:border-white/10 text-brown dark:text-cream text-xs font-bold hover:bg-brown/5 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmContractSignature}
                className="flex items-center gap-1.5 py-3 px-6 rounded-xl text-xs font-bold text-cream bg-green-600 hover:bg-green-700 shadow-md active:scale-98 transition-all cursor-pointer"
              >
                <CheckCircle2 size={14} />
                Confirm & Seal Contract
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
