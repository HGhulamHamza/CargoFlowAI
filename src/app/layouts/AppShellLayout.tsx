import { useState, type FormEvent } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Avatar } from '@/components/ui/Avatar';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { ROUTES } from '@/lib/routes';
import { exceptionsService } from '@/services/exceptionsService';
import { settingsService } from '@/services/settingsService';
import { cn } from '@/utils/cn';
import { USER_ROLE_LABELS } from '@/utils/labels';

export function AppShellLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const { data: exceptions = [] } = useQuery({
    queryKey: QUERY_KEYS.exceptions,
    queryFn: exceptionsService.list,
  });

  const { data: settings } = useQuery({
    queryKey: QUERY_KEYS.settings,
    queryFn: settingsService.get,
  });

  const openExceptionsCount = exceptions.filter((e) => e.status !== 'resolved').length;

  const navItems = [
    { to: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { to: ROUTES.SHIPMENTS, label: 'Shipments', icon: Package },
    { to: ROUTES.DOCUMENTS, label: 'Documents', icon: FileText },
    {
      to: ROUTES.EXCEPTIONS,
      label: 'Exceptions',
      icon: AlertTriangle,
      badge: openExceptionsCount > 0 ? openExceptionsCount : undefined,
    },
    { to: ROUTES.TEAM, label: 'Team', icon: Users },
    { to: ROUTES.SETTINGS, label: 'Settings', icon: Settings },
  ];

  const handleQuickSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    navigate(`${ROUTES.SHIPMENTS}?q=${encodeURIComponent(q)}`);
    setQuickSearch('');
  };

  const handleLogout = async () => {
    await logout();
    showToast({ type: 'info', title: 'Signed out', description: 'Your session has been closed.' });
    navigate(ROUTES.LOGIN);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      <div className="flex h-15 items-center justify-between border-b border-slate-800 px-4">
        <BrandLogo theme="dark" />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 pt-4 pb-2">
        <div className="flex items-center gap-2 rounded-md border border-slate-800 bg-slate-800/50 px-2.5 py-2">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-teal-400" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-100">
              {settings?.company.name ?? 'Meridian Freight'}
            </p>
            <p className="truncate text-[10px] text-slate-400">
              SCAC {settings?.company.scacCode ?? 'MRDF'} · Workspace
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-2" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                cn(
                  'group flex items-center justify-between rounded-md px-2.5 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-teal-600/15 text-teal-300'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-teal-400' : 'text-slate-400 group-hover:text-slate-200',
                      )}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                        isActive
                          ? 'bg-teal-500/25 text-teal-200'
                          : 'bg-red-500/20 text-red-300',
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <div className="rounded-md bg-slate-800/60 px-3 py-2.5 text-[11px] text-slate-400">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-300">Environment</span>
            <span className="inline-flex items-center gap-1 text-teal-400">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Demo Data
            </span>
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
            Local mock service active. Ready for API backend integration.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shrink-0">{sidebarContent}</aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleQuickSearchSubmit} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search shipment ref, customer, or port (press Enter)..."
                className="h-9 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/15"
              />
            </form>
          </div>

          {/* Right user menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-md border border-transparent px-2 py-1.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <Avatar name={user?.name ?? 'User'} color={user?.avatarColor} size="sm" />
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate-800 leading-tight">
                  {user?.name ?? 'Elena Vance'}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight">
                  {user ? USER_ROLE_LABELS[user.role] : 'Operations Manager'}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setUserMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 z-20 mt-1.5 w-56 rounded-lg border border-slate-200 bg-white py-1.5 shadow-lg">
                  <div className="border-b border-slate-100 px-3.5 py-2">
                    <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate(ROUTES.SETTINGS);
                    }}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-400" />
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
