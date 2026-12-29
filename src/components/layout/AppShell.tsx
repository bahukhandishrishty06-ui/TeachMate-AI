import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  Home,
  Library,
  Menu,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/create', label: 'Create Paper', icon: Sparkles },
  { to: '/library', label: 'Saved Papers', icon: FolderOpen },
  { to: '/question-bank', label: 'Question Bank', icon: Library },
  { to: '/materials', label: 'Study Materials', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentNav =
    NAV_ITEMS.find((item) =>
      'end' in item && item.end
        ? location.pathname === item.to
        : location.pathname.startsWith(item.to),
    ) ?? NAV_ITEMS[0];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon, ...rest }) => (
        <NavLink
          key={to}
          to={to}
          end={'end' in rest ? rest.end : undefined}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-pastel-sage text-pastel-sage-ink'
                : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground',
            )
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card/90">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pastel-sage text-pastel-sage-ink">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-bold leading-none text-foreground">
              TeachMate AI
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Nursery to Class 5</p>
          </div>
        </div>

        <div className="mt-2 flex-1">{renderNavLinks()}</div>

        <div className="p-4">
          <div className="rounded-2xl bg-pastel-butter/70 p-4 border border-border/60">
            <div className="flex items-center gap-2 text-pastel-butter-ink text-xs font-semibold">
              <FileSpreadsheet className="h-4 w-4" />
              <span>English & हिन्दी Ready</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foreground/75">
              Instant start enabled — no sign-in needed to create and print papers.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-foreground/25 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-card shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-5 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pastel-sage text-pastel-sage-ink">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="font-display font-bold text-foreground">TeachMate AI</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex-1">{renderNavLinks(() => setMobileOpen(false))}</div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/80 bg-background/90 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-semibold text-foreground truncate">
              {currentNav.label}
            </h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex h-2 w-2 rounded-full bg-pastel-sage-ink/70" />
            <span>Ready to teach</span>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>

        <footer className="no-print border-t border-border/60 py-4 px-4 text-center text-xs text-muted-foreground">
          Made with love by Shrishty for her mom
        </footer>
      </div>
    </div>
  );
}
