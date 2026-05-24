import { 
  LayoutDashboard, 
  Users, 
  Mail, 
  LogOut, 
  Menu,
  X,
  Shield
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  sessionEmail: string;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  onLogout, 
  isOpen, 
  setIsOpen,
  sessionEmail
}: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'leads', label: 'Leads (CRM)', icon: Users },
    { id: 'newsletters', label: 'Newsletters', icon: Mail },
    { id: 'admins', label: 'Admin Logins', icon: Shield },
  ];

  return (
    <>
      {/* Mobile Toggle Button */}
      <div className="md:hidden fixed top-4 right-4 z-50 no-print">
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="p-2.5 rounded-full bg-brown text-cream shadow-lg hover:scale-105 active:scale-95 transition-transform"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar Container */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white/70 dark:bg-white/5 backdrop-blur-xl border-r border-brown/8 dark:border-white/10 p-6 flex flex-col justify-between transition-transform duration-300 no-print
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="space-y-8">
          {/* Logo / Title */}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-orange font-serif text-3xl font-bold tracking-tight">DBL</span>
              <span className="text-xs uppercase tracking-widest font-semibold px-2 py-0.5 rounded bg-orange/10 text-orange border border-orange/10">Admin</span>
            </div>
            <p className="text-[10px] text-brown/50 dark:text-white/40 uppercase tracking-widest font-bold mt-2">Centralized Hub</p>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                    ${isActive 
                      ? 'bg-brown text-cream dark:bg-orange dark:text-cream shadow-sm' 
                      : 'text-brown/75 dark:text-white/70 hover:bg-brown/5 dark:hover:bg-white/5 hover:text-brown dark:hover:text-white'
                    }
                  `}
                >
                  <Icon size={18} className={`transition-transform duration-200 ${isActive ? '' : 'group-hover:scale-110'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer controls & Profile */}
        <div className="space-y-4 pt-6 border-t border-brown/8 dark:border-white/10">
          {/* Profile Widget */}
          <div className="px-2">
            <div className="text-xs font-semibold text-brown/40 dark:text-white/30 uppercase tracking-wider">Logged In As</div>
            <div className="text-sm font-bold text-brown dark:text-cream truncate mt-0.5" title={sessionEmail}>
              {sessionEmail}
            </div>
          </div>

          <div className="px-1">
            {/* Logout */}
            <button
              onClick={onLogout}
              className="w-full p-2.5 rounded-lg border border-red-500/20 text-red-500 hover:bg-red-500/5 transition-colors flex items-center justify-center gap-2 text-xs font-medium cursor-pointer"
            >
              <LogOut size={16} />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Backdrop overlay for mobile */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          className="md:hidden fixed inset-0 z-30 bg-black/30 dark:bg-black/60 backdrop-blur-sm no-print"
        />
      )}
    </>
  );
}
