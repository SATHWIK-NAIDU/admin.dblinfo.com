import { useState, useEffect } from 'react';
import { Search, Trash2, Mail, Phone, Calendar, Briefcase, DollarSign, Filter, Eye, X } from 'lucide-react';
import { isDemoMode, demoStore, supabase } from '../lib/supabase';

interface Lead {
  id: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  budget?: string;
  services_interested?: string;
  message: string;
  status: 'New' | 'Contacted' | 'Closed';
  created_at: string;
}

interface LeadsProps {
  leads: Lead[];
  onLeadsUpdated: (updatedLeads: Lead[]) => void;
}

export default function Leads({ leads, onLeadsUpdated }: LeadsProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'New' | 'Contacted' | 'Closed'>('All');
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // Sync internal filtering
  useEffect(() => {
    let result = [...leads];
    
    // Status Filter
    if (statusFilter !== 'All') {
      result = result.filter(l => l.status === statusFilter);
    }
    
    // Search Term
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      result = result.filter(l => 
        l.name.toLowerCase().includes(term) ||
        l.email.toLowerCase().includes(term) ||
        (l.company && l.company.toLowerCase().includes(term)) ||
        l.message.toLowerCase().includes(term)
      );
    }
    
    setFilteredLeads(result);
  }, [leads, statusFilter, searchTerm]);

  // Update inline status handler
  const handleUpdateStatus = async (leadId: string, newStatus: 'New' | 'Contacted' | 'Closed') => {
    if (isDemoMode) {
      const updated = demoStore.updateLeadStatus(leadId, newStatus);
      onLeadsUpdated(updated);
    } else {
      try {
        const { error } = await supabase
          .from('leads')
          .update({ status: newStatus })
          .eq('id', leadId);
        
        if (error) throw error;
        
        // Refresh local leads list
        const updated = leads.map(l => l.id === leadId ? { ...l, status: newStatus } : l);
        onLeadsUpdated(updated);
      } catch (err) {
        console.error('Failed to update status in Supabase:', err);
      }
    }
    
    // Update selected lead details card if expanded
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead({ ...selectedLead, status: newStatus });
    }
  };

  // Delete lead handler
  const handleDeleteLead = async (leadId: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this lead?')) return;
    
    if (isDemoMode) {
      const updated = demoStore.deleteLead(leadId);
      onLeadsUpdated(updated);
    } else {
      try {
        const { error } = await supabase
          .from('leads')
          .delete()
          .eq('id', leadId);
          
        if (error) throw error;
        
        const updated = leads.filter(l => l.id !== leadId);
        onLeadsUpdated(updated);
      } catch (err) {
        console.error('Failed to delete lead from Supabase:', err);
      }
    }
    
    if (selectedLead && selectedLead.id === leadId) {
      setSelectedLead(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-4xl font-serif font-bold text-brown dark:text-cream leading-tight">
          CRM Pipelines & Leads
        </h1>
        <p className="text-sm text-brown/60 dark:text-white/50 mt-1.5 font-medium">
          Track and manage project inquiries and business requests from your digital agency platforms.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white/40 dark:bg-white/5 p-4 rounded-2xl border border-brown/8 dark:border-white/10 shadow-sm">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-brown/40 dark:text-white/40">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search name, email, query..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-4 py-2.5 rounded-xl border border-brown/15 bg-white/50 dark:bg-white/5 text-brown dark:text-cream text-xs placeholder-brown/40 dark:placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-orange focus:border-orange transition-all"
          />
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <span className="text-xs font-bold text-brown/45 dark:text-white/35 flex items-center gap-1 uppercase mr-2 tracking-wider shrink-0">
            <Filter size={12} />
            Status:
          </span>
          {(['All', 'New', 'Contacted', 'Closed'] as const).map((tab) => {
            const isActive = statusFilter === tab;
            return (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`
                  px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0
                  ${isActive 
                    ? 'bg-brown text-cream dark:bg-orange dark:text-cream' 
                    : 'text-brown/70 dark:text-white/70 hover:bg-brown/5 dark:hover:bg-white/5'
                  }
                `}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Leads Table & Cards Container */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Main List Table (cols 2) */}
        <div className="lg:col-span-2 bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
          
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-brown/[0.02] dark:bg-white/[0.02] border-b border-brown/8 dark:border-white/10">
                <tr className="text-brown/40 dark:text-white/35 font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Client Detail</th>
                  <th className="px-6 py-4">Interested In</th>
                  <th className="px-6 py-4">Budget</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brown/5 dark:divide-white/5">
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-brown/40 dark:text-white/40 font-medium">
                      No matching CRM leads found.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr 
                      key={lead.id} 
                      className={`hover:bg-brown/2 dark:hover:bg-white/2 transition-colors cursor-pointer ${
                        selectedLead?.id === lead.id ? 'bg-orange/5 dark:bg-orange/5' : ''
                      }`}
                      onClick={() => setSelectedLead(lead)}
                    >
                      <td className="px-6 py-4">
                        <div className="font-bold text-brown dark:text-cream text-sm leading-snug">{lead.name}</div>
                        <div className="text-brown/50 dark:text-white/40 mt-0.5">{lead.company || 'No Company'}</div>
                        <div className="text-[10px] text-brown/40 dark:text-white/30 mt-1 flex items-center gap-1">
                          <Calendar size={10} />
                          {new Date(lead.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-brown/80 dark:text-white/70 max-w-[180px] truncate font-medium" title={lead.services_interested}>
                          {lead.services_interested || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-brown/70 dark:text-white/60 font-semibold">
                        {lead.budget || '-'}
                      </td>
                      <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.status}
                          onChange={(e) => handleUpdateStatus(lead.id, e.target.value as any)}
                          className={`text-xs rounded-full px-3 py-1 font-bold border bg-white dark:bg-[#160B06] focus:outline-none transition-colors cursor-pointer ${
                            lead.status === 'Closed' ? 'border-green-500/30 text-green-600 dark:text-green-400' :
                            lead.status === 'Contacted' ? 'border-blue-500/30 text-blue-600 dark:text-blue-400' :
                            'border-yellow-500/30 text-yellow-600 dark:text-yellow-400'
                          }`}
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedLead(lead)}
                            className="p-2 rounded-lg text-brown/55 dark:text-white/50 hover:bg-brown/5 dark:hover:bg-white/5 transition-colors"
                            title="Expand Details"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteLead(lead.id)}
                            className="p-2 rounded-lg text-red-500 hover:bg-red-500/5 transition-colors"
                            title="Delete Lead"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Lists Cards View */}
          <div className="block md:hidden divide-y divide-brown/5 dark:divide-white/5 p-4 space-y-4">
            {filteredLeads.length === 0 ? (
              <div className="py-8 text-center text-brown/40 dark:text-white/40 font-medium text-xs">
                No matching CRM leads found.
              </div>
            ) : (
              filteredLeads.map((lead) => (
                <div 
                  key={lead.id} 
                  onClick={() => setSelectedLead(lead)}
                  className={`py-3.5 space-y-3 cursor-pointer ${selectedLead?.id === lead.id ? 'bg-orange/5 rounded-xl p-3' : ''}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="text-[10px] text-brown/45 dark:text-white/35 flex items-center gap-1">
                        <Calendar size={10} />
                        {new Date(lead.created_at).toLocaleDateString()}
                      </div>
                      <h4 className="font-bold text-brown dark:text-cream text-base leading-tight mt-0.5">{lead.name}</h4>
                      <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5">{lead.company || 'No Company'}</p>
                    </div>
                    <select
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleUpdateStatus(lead.id, e.target.value as any)}
                      className={`text-[10px] rounded-full px-2.5 py-0.5 font-bold border bg-white dark:bg-[#160B06] focus:outline-none transition-colors cursor-pointer ${
                        lead.status === 'Closed' ? 'border-green-500/30 text-green-600 dark:text-green-400' :
                        lead.status === 'Contacted' ? 'border-blue-500/30 text-blue-600 dark:text-blue-400' :
                        'border-yellow-500/30 text-yellow-600 dark:text-yellow-400'
                      }`}
                    >
                      <option value="New">New</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs bg-brown/[0.01] dark:bg-white/[0.01] p-3 rounded-lg border border-brown/5 dark:border-white/5">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-brown/40 dark:text-white/35 tracking-wider">Interest</div>
                      <div className="font-medium text-brown/80 dark:text-white/70 truncate mt-0.5">{lead.services_interested || '-'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase font-bold text-brown/40 dark:text-white/35 tracking-wider">Budget</div>
                      <div className="font-bold text-brown/80 dark:text-white/70 mt-0.5">{lead.budget || '-'}</div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-1">
                    <span className="text-orange dark:text-orange-lt font-bold flex items-center gap-1">
                      Expand Details <Eye size={12} />
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteLead(lead.id);
                      }}
                      className="text-red-500 hover:scale-105 active:scale-95 transition-transform"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Selected Lead Details Panel (col 1) */}
        <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm sticky top-6 space-y-6">
          <div className="flex justify-between items-center border-b border-brown/5 dark:border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-serif font-bold text-brown dark:text-cream">Lead Specification</h3>
              <p className="text-xs text-brown/50 dark:text-white/40 mt-0.5">Comprehensive inquiries review</p>
            </div>
            {selectedLead && (
              <button 
                onClick={() => setSelectedLead(null)}
                className="p-1 rounded bg-brown/5 dark:bg-white/5 text-brown/60 dark:text-white/40 hover:scale-105 transition-transform"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {selectedLead ? (
            <div className="space-y-6 animate-fade-in">
              {/* Header profile info */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold text-orange uppercase tracking-widest">{selectedLead.company || 'Private Inquiry'}</div>
                <h4 className="text-xl font-bold font-sans text-brown dark:text-cream">{selectedLead.name}</h4>
                <div className="flex items-center gap-1.5 text-xs text-brown/60 dark:text-white/50">
                  <Calendar size={12} />
                  Submitted: {new Date(selectedLead.created_at).toLocaleString()}
                </div>
              </div>

              {/* Status Picker Panel */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-brown/40 dark:text-white/40 uppercase tracking-widest block">Pipeline Status</span>
                <div className="flex gap-2">
                  {(['New', 'Contacted', 'Closed'] as const).map((status) => {
                    const isCurrent = selectedLead.status === status;
                    return (
                      <button
                        key={status}
                        onClick={() => handleUpdateStatus(selectedLead.id, status)}
                        className={`
                          flex-1 py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer
                          ${isCurrent 
                            ? status === 'Closed' ? 'bg-green-500/10 border-green-500/30 text-green-600 dark:text-green-400 font-extrabold' :
                              status === 'Contacted' ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400 font-extrabold' :
                              'bg-yellow-500/10 border-yellow-500/30 text-yellow-600 dark:text-yellow-400 font-extrabold'
                            : 'border-brown/12 dark:border-white/10 text-brown/60 dark:text-white/50 hover:bg-brown/5 dark:hover:bg-white/5'
                          }
                        `}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Client Contacts */}
              <div className="space-y-3 bg-brown/5 dark:bg-white/5 p-4 rounded-2xl border border-brown/5 dark:border-white/5 text-xs">
                <div className="flex items-center gap-3">
                  <Mail size={14} className="text-brown/40 dark:text-white/40 shrink-0" />
                  <a href={`mailto:${selectedLead.email}`} className="text-brown hover:text-orange dark:text-cream dark:hover:text-orange-lt transition-colors break-all font-semibold">
                    {selectedLead.email}
                  </a>
                </div>
                {selectedLead.phone && (
                  <div className="flex items-center gap-3 border-t border-brown/5 dark:border-white/5 pt-3">
                    <Phone size={14} className="text-brown/40 dark:text-white/40 shrink-0" />
                    <a href={`tel:${selectedLead.phone}`} className="text-brown hover:text-orange dark:text-cream dark:hover:text-orange-lt transition-colors font-semibold">
                      {selectedLead.phone}
                    </a>
                  </div>
                )}
              </div>

              {/* Interested / Budget details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 border border-brown/8 dark:border-white/10 rounded-xl space-y-1.5 bg-white/20 dark:bg-white/2">
                  <span className="text-[10px] font-bold text-brown/40 dark:text-white/45 uppercase tracking-wider flex items-center gap-1.5">
                    <Briefcase size={10} />
                    Service
                  </span>
                  <div className="font-bold text-brown dark:text-cream leading-tight">{selectedLead.services_interested || '-'}</div>
                </div>

                <div className="p-3 border border-brown/8 dark:border-white/10 rounded-xl space-y-1.5 bg-white/20 dark:bg-white/2">
                  <span className="text-[10px] font-bold text-brown/40 dark:text-white/45 uppercase tracking-wider flex items-center gap-1.5">
                    <DollarSign size={10} />
                    Budget
                  </span>
                  <div className="font-bold text-brown dark:text-cream leading-tight">{selectedLead.budget || '-'}</div>
                </div>
              </div>

              {/* message */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-brown/40 dark:text-white/40 uppercase tracking-widest block">Message Inquiries</span>
                <div className="p-4 rounded-2xl bg-brown/[0.02] dark:bg-white/[0.02] border border-brown/8 dark:border-white/10 text-xs text-brown/80 dark:text-white/80 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto font-medium">
                  {selectedLead.message}
                </div>
              </div>

              {/* Action delete footer */}
              <div className="border-t border-brown/5 dark:border-white/5 pt-4">
                <button
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 hover:scale-98 text-xs font-bold transition-all cursor-pointer"
                >
                  <Trash2 size={14} />
                  Delete Inquiries Entry
                </button>
              </div>
            </div>
          ) : (
            <div className="py-24 text-center text-brown/40 dark:text-white/40 text-xs font-medium space-y-2">
              <Eye size={24} className="mx-auto text-brown/20 dark:text-white/10" />
              <div>Select a lead from the crm pipeline to inspect detailed message inquiries.</div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
