import { 
  Users, 
  Mail, 
  ArrowRight
} from 'lucide-react';

interface DashboardProps {
  leads: any[];
  newsletters: any[];
  setActiveTab: (tab: string) => void;
}

export default function Dashboard({ 
  leads, 
  newsletters, 
  setActiveTab
}: DashboardProps) {
  
  // Calculate Leads metrics
  const totalLeads = leads.length;
  const newLeads = leads.filter(l => l.status === 'New').length;

  // Calculate Newsletters metrics
  const totalNewsletters = newsletters.length;

  const stats = [
    {
      label: 'CRM Leads',
      value: totalLeads,
      description: `${newLeads} new pipelines`,
      icon: Users,
      color: 'text-orange bg-orange/10 border-orange/20',
      action: 'leads'
    },
    {
      label: 'Subscribers',
      value: totalNewsletters,
      description: 'Active news lists',
      icon: Mail,
      color: 'text-blue-500 bg-blue-500/10 border-blue-500/20',
      action: 'newsletters'
    }
  ];

  return (
    <div className="space-y-10">
      
      {/* Welcome Heading */}
      <div>
        <h1 className="text-4xl font-serif font-bold text-brown dark:text-cream leading-tight">
          Performance Overview
        </h1>
        <p className="text-sm text-brown/60 dark:text-white/50 mt-1.5 font-medium">
          Welcome back. Here is the operational and financial summary for your digital agency.
        </p>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div 
              key={i}
              onClick={() => setActiveTab(stat.action)}
              className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-orange/30 hover:shadow-md dark:hover:border-white/20 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-brown/50 dark:text-white/40 uppercase tracking-wider">{stat.label}</p>
                  <h3 className="text-2xl font-bold font-sans text-brown dark:text-cream mt-2 tracking-tight">{stat.value}</h3>
                </div>
                <div className={`p-3 rounded-xl border shrink-0 ${stat.color} group-hover:scale-105 transition-transform`}>
                  <Icon size={20} />
                </div>
              </div>
              <div className="border-t border-brown/5 dark:border-white/5 pt-4 mt-4 flex items-center justify-between text-xs">
                <span className="text-brown/60 dark:text-white/40 font-medium">{stat.description}</span>
                <span className="text-orange dark:text-orange-lt font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Manage <ArrowRight size={12} />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Panel Content */}
      <div className="bg-white/60 dark:bg-white/5 border border-brown/8 dark:border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex justify-between items-center border-b border-brown/5 dark:border-white/5 pb-4">
          <div>
            <h3 className="text-lg font-bold text-brown dark:text-cream">Recent Pipeline Leads</h3>
            <p className="text-xs text-brown/55 dark:text-white/40 mt-0.5">Submissions collected from contact page</p>
          </div>
          <button 
            onClick={() => setActiveTab('leads')}
            className="text-xs font-bold text-orange hover:text-orange-dk dark:text-orange-lt dark:hover:text-orange flex items-center gap-1 transition-colors"
          >
            View CRM <ArrowRight size={12} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-brown/8 dark:border-white/10 text-brown/40 dark:text-white/35 font-bold uppercase tracking-wider">
                <th className="pb-3 pr-4 font-bold">Client / Company</th>
                <th className="pb-3 pr-4 font-bold">Interested Service</th>
                <th className="pb-3 pr-4 font-bold">Budget</th>
                <th className="pb-3 font-bold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brown/5 dark:divide-white/5">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-brown/40 dark:text-white/40">No pipeline leads logged yet.</td>
                </tr>
              ) : (
                leads.slice(0, 4).map((lead) => (
                  <tr key={lead.id} className="hover:bg-brown/2 dark:hover:bg-white/2 transition-colors">
                    <td className="py-4 pr-4">
                      <div className="font-bold text-brown dark:text-cream">{lead.name}</div>
                      <div className="text-brown/50 dark:text-white/40 mt-0.5">{lead.company || 'No Company'}</div>
                    </td>
                    <td className="py-4 pr-4 text-brown/80 dark:text-white/70 max-w-[150px] truncate" title={lead.services_interested}>
                      {lead.services_interested || '-'}
                    </td>
                    <td className="py-4 pr-4 text-brown/70 dark:text-white/60 font-medium">
                      {lead.budget || '-'}
                    </td>
                    <td className="py-4 text-right">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        lead.status === 'Closed' ? 'bg-green-500/10 border-green-500/25 text-green-600 dark:text-green-400' :
                        lead.status === 'Contacted' ? 'bg-blue-500/10 border-blue-500/25 text-blue-600 dark:text-blue-400' :
                        'bg-yellow-500/10 border-yellow-500/25 text-yellow-600 dark:text-yellow-400'
                      }`}>
                        {lead.status || 'New'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
