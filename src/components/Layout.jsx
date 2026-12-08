import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  Briefcase,
  Calculator,
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShoppingCart,
  Store,
  Tags,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useAuth } from '../context/AuthContext.jsx';
import logo from '../assets/logo.png';
import ChangePasswordModal from './ChangePasswordModal.jsx';

const navSections = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Inventory',
    items: [
      { label: 'Products', to: '/products', icon: Package },
      { label: 'Categories & Brands', to: '/catalog', icon: Tags },
      { label: 'Stock', to: '/stock', icon: Boxes, end: true },
      { label: 'Stock Adjustments', to: '/stock/movements', icon: ArrowLeftRight },
      { label: 'Stock Valuation', to: '/stock/valuation', icon: Calculator },
      { label: 'Stock Alerts', to: '/stock/alerts', icon: AlertTriangle },
    ],
  },
  {
    title: 'Sales',
    items: [
      { label: 'POS Billing', to: '/pos', icon: ShoppingCart },
      { label: 'Sales', to: '/sales', icon: Receipt },
      { label: 'Returns', to: '/returns', icon: RotateCcw },
    ],
  },
  {
    title: 'Purchasing',
    items: [
      { label: 'Purchases', to: '/purchases', icon: Package },
      { label: 'Suppliers', to: '/suppliers', icon: Store },
    ],
  },
  {
    title: 'Business',
    items: [
      { label: 'Customers', to: '/customers', icon: Users },
      { label: 'Expenses', to: '/expenses', icon: Wallet },
    ],
  },
];

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'A';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const paletteInput = useRef(null);
  const mainRef = useRef(null);
  const reduced = useRef(
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const sidebarOpen = mobileSidebarOpen;
  const setSidebarOpen = setMobileSidebarOpen;
  const toggleSidebar = () => {
    if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
      setDesktopSidebarOpen((v) => !v);
    } else {
      setMobileSidebarOpen((v) => !v);
    }
  };

  const allItems = useMemo(
    () =>
      navSections.flatMap((section) =>
        section.items
          .filter((item) => item.to)
          .map((item) => ({ ...item, section: section.title }))
      ),
    []
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.section.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      const timer = setTimeout(() => paletteInput.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [paletteOpen]);

  useEffect(() => {
    if (reduced.current || !mainRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform' }
      );
    }, mainRef);
    return () => ctx.revert();
  }, [location.pathname]);

  const go = (to) => {
    setPaletteOpen(false);
    setSidebarOpen(false);
    navigate(to);
  };

  return (
    <div className="app-shell min-h-screen text-[var(--text)]">

      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-20 bg-black/55 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Black sidebar */}
      <aside
        className={`fixed bottom-2 left-2 top-2 z-40 flex w-[215px] flex-col overflow-hidden rounded-2xl bg-black shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-[110%]'
        } ${desktopSidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-[110%]'}`}
      >
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex flex-1 items-center justify-center">
            <img src={logo} alt="POS System" className="block h-auto w-full max-w-[180px] object-contain" />
          </div>
          <button
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {navSections.map((section, idx) => (
            <div key={section.title} className={idx === 0 ? 'mt-1' : 'mt-2'}>
              <div className="space-y-0.5">
                {section.items.map(({ label, to, icon: Icon, end }) =>
                  to ? (
                    <NavLink
                      key={label}
                      to={to}
                      end={end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `group flex h-9 items-center gap-[11px] rounded-[10px] px-2.5 text-[14px] font-medium transition-all duration-150 ${
                          isActive
                            ? 'bg-white font-semibold text-[#1A1A1A] shadow-[0_4px_12px_rgba(0,0,0,0.30)]'
                            : 'text-white hover:bg-[rgba(163,29,60,0.18)]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            size={19}
                            strokeWidth={2.2}
                            className={isActive ? 'text-[#7F1230]' : 'text-white/90'}
                          />
                          <span>{label}</span>
                        </>
                      )}
                    </NavLink>
                  ) : (
                    <button
                      key={label}
                      disabled
                      className="flex h-9 w-full cursor-not-allowed items-center gap-[11px] rounded-[10px] px-2.5 text-[14px] font-medium text-white/35"
                    >
                      <Icon size={19} strokeWidth={2.2} />
                      <span>{label}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto px-2.5 pb-3 pt-1.5">
          <div className="mb-1.5 border-t border-white/[0.12]" />
          <button
            onClick={logout}
            className="flex h-9 w-full items-center gap-[11px] rounded-[10px] px-2.5 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[rgba(163,29,60,0.18)]"
          >
            <LogOut size={19} strokeWidth={2.2} className="text-[#E24B5F]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Top bar */}
      <header className={`app-topbar sticky top-0 z-30 flex h-[72px] items-center gap-5 pl-5 pr-5 text-white shadow-[0_4px_18px_rgba(94,11,31,0.22)] transition-[margin] duration-200 lg:rounded-tl-[24px] ${desktopSidebarOpen ? 'lg:ml-[231px]' : 'lg:ml-0'}`}>
          <button
            aria-label="Toggle sidebar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-white/[0.15] text-white transition-colors duration-150 hover:bg-white/[0.24]"
            onClick={toggleSidebar}
          >
            <Menu size={22} strokeWidth={2.2} />
          </button>

          <button
            onClick={() => setPaletteOpen(true)}
            className="hidden h-12 w-[440px] max-w-full items-center gap-3 rounded-full bg-white px-5 text-left shadow-[0_2px_10px_rgba(0,0,0,0.08)] transition-shadow duration-150 hover:shadow-[0_4px_14px_rgba(0,0,0,0.12)] md:flex"
          >
            <Search size={20} className="shrink-0 text-[#7A7A7A]" strokeWidth={2.2} />
            <span className="truncate text-[15px] text-[#7A7A7A]">Search anything... (Ctrl + K)</span>
          </button>

          <button
            aria-label="Search"
            onClick={() => setPaletteOpen(true)}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-[12px] bg-white/[0.15] text-white md:hidden"
          >
            <Search size={20} />
          </button>

          <div className="ml-auto flex items-center gap-4">
            {/* Notifications */}
            <div className="relative">
              <button
                aria-label="Notifications"
                onClick={() => {
                  setNotificationsOpen((open) => !open);
                  setProfileOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/10"
              >
                <Bell size={26} strokeWidth={2} />
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-[#8A1534]">
                  3
                </span>
              </button>
              {notificationsOpen && (
                <>
                  <button aria-label="Close notifications" className="fixed inset-0 z-30 cursor-default" onClick={() => setNotificationsOpen(false)} />
                  <div className="absolute right-0 z-40 mt-3 w-72 overflow-hidden rounded-[14px] border border-[#E5E1E3] bg-white text-[#1A1A1A] shadow-[0_10px_30px_rgba(26,26,26,0.14)]">
                    <div className="flex items-center justify-between border-b border-[#EEE9EB] px-4 py-3">
                      <p className="text-sm font-semibold text-[#1A1A1A]">Notifications</p>
                      <span className="rounded-full bg-[#FBE9ED] px-2 py-0.5 text-[11px] font-semibold text-[#7F1230]">3 new</span>
                    </div>
                    <div className="px-4 py-4 text-sm text-[#6B6B6B]">You have new notifications.</div>
                  </div>
                </>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((open) => !open);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 transition-colors duration-150 hover:bg-white/10"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/20 text-[16px] font-semibold text-white ring-2 ring-white/20">
                  {initialsOf(user?.name)}
                </span>
                <span className="hidden text-[16px] font-bold text-white sm:block">{user?.name || 'Admin'}</span>
                <ChevronDown size={18} strokeWidth={2.2} className="hidden text-white/90 sm:block" />
              </button>
              {profileOpen && (
                <>
                  <button aria-label="Close profile menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 z-40 mt-3 w-60 overflow-hidden rounded-[14px] border border-[#E5E1E3] bg-white text-[#1A1A1A] shadow-[0_10px_30px_rgba(26,26,26,0.14)]">
                    <div className="flex items-center gap-3 border-b border-[#EEE9EB] px-4 py-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#7F1230] to-[#5E0B1F] text-sm font-bold text-white">
                        {initialsOf(user?.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1A1A1A]">{user?.name || 'Admin'}</p>
                        <p className="truncate text-xs text-[#6B6B6B]">{user?.email}</p>
                      </div>
                    </div>
                    <div className="p-1.5">
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          setPasswordOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED]"
                      >
                        <KeyRound size={16} className="text-[#7F1230]" />
                        Change password
                      </button>
                      <button
                        onClick={() => setProfileOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm text-[#1A1A1A] transition-colors duration-150 hover:bg-[#FBE9ED]"
                      >
                        <UserRound size={16} className="text-[#7F1230]" />
                        View profile
                      </button>
                    </div>
                    <div className="border-t border-[#EEE9EB] p-1.5">
                      <button
                        onClick={logout}
                        className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm font-medium text-[#DC2626] transition-colors duration-150 hover:bg-[#FDE8E8]"
                      >
                        <LogOut size={16} />
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

      <div className={`relative z-10 min-w-0 flex-1 transition-[padding] duration-200 ${desktopSidebarOpen ? 'lg:pl-[231px]' : 'lg:pl-0'}`}>
        <div className={`min-h-[calc(100vh-72px)] ${desktopSidebarOpen ? 'lg:mb-2 lg:min-h-[calc(100vh-80px)] lg:rounded-l-[24px] lg:border-l lg:border-[#E5E1E3] lg:shadow-[-14px_0_34px_rgba(94,11,31,0.07)]' : ''}`}>
          <main ref={mainRef} className="p-3 sm:p-5 lg:p-6">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Command palette / global search */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-24 backdrop-blur-sm">
          <button
            aria-label="Close search"
            className="fixed inset-0 cursor-default"
            onClick={() => setPaletteOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-black/5 bg-white shadow-2xl">
            <div className="flex items-center gap-2 border-b border-neutral-100 px-4 py-3">
              <Search size={18} className="text-neutral-400" />
              <input
                ref={paletteInput}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && results[0]) go(results[0].to);
                }}
                placeholder="Search pages, modules…"
                className="no-focus-ring w-full border-0 bg-transparent text-sm text-neutral-800 outline-none"
              />
              <kbd className="rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-400">
                Esc
              </kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-neutral-400">No matches found</p>
              ) : (
                results.map(({ label, to, icon: Icon, section }) => (
                  <button
                    key={`${section}-${label}`}
                    onClick={() => go(to)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-neutral-700 transition hover:bg-[#7A0A1E]/5 hover:text-[#7A0A1E]"
                  >
                    <Icon size={17} />
                    <span className="font-medium">{label}</span>
                    <span className="ml-auto text-[11px] uppercase tracking-wide text-neutral-400">
                      {section}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
