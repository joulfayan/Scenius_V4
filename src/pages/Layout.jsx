

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { User } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { I18nProvider } from '@/components/i18n/I18nProvider';
import { LanguageToggle } from '@/components/i18n/LanguageToggle';
import { useI18n } from '@/components/i18n/I18nProvider';
import {
  LayoutDashboard,
  FolderOpen,
  LogOut,
  Loader2,
  Settings // Imported Settings icon
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

const SimpleNav = ({ currentPageName }) => {
  const { t, tTitle, isRTL } = useI18n();
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [userError, setUserError] = useState(false);

  useEffect(() => {
    const loadUser = async (attempt = 1) => {
      setLoadingUser(true);
      try {
        const currentUser = await User.me();
        setUser(currentUser);
        setUserError(false);
      } catch (error) {
        console.error('Failed to load user:', error);
        
        // Retry logic for network errors
        if (error.message && error.message.includes('Network Error') && attempt < 3) {
          setTimeout(() => {
            loadUser(attempt + 1);
          }, 2000 * attempt); // Exponential backoff for retries
          return;
        }
        
        setUserError(true);
        console.error('Failed to load user after retries:', error);
      } finally {
        setLoadingUser(false);
      }
    };
    
    loadUser();
  }, []);

  const handleLogout = async () => {
    try {
      await User.logout();
      // On successful logout, clear user state and potentially redirect
      setUser(null);
      // For a full app, you might want to redirect to login or home page
      window.location.reload(); 
    } catch (error) {
      console.error('Logout failed:', error);
      // Force reload on logout failure to clear any cached state that might be problematic
      window.location.reload();
    }
  };

  const menuItems = [
    { 
      key: 'dashboard', 
      name: tTitle('nav.dashboard'), 
      page: 'Dashboard', 
      icon: LayoutDashboard 
    },
    { 
      key: 'projects', 
      name: tTitle('nav.projects'), 
      page: 'Projects', 
      icon: FolderOpen 
    }
  ];

  return (
    <div className="bg-[var(--surface-1)] border-b border-[var(--line)] p-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-8">
          <h1 className="text-xl font-bold text-[var(--fg)]">Scenius</h1>
          
          <nav className="hidden md:flex items-center gap-2">
            {menuItems.map((item) => {
              const isActive = currentPageName === item.page;
              const Icon = item.icon;

              return (
                <Link
                  key={item.key}
                  to={createPageUrl(item.page)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium",
                    isActive 
                      ? "bg-[var(--accent)]/10 text-[var(--accent)]" 
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]",
                    isRTL && "flex-row-reverse"
                  )}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Controls + User */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>

          {loadingUser ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--fg-muted)]" />
              <span className="text-sm text-[var(--fg-muted)]">Loading...</span>
            </div>
          ) : userError ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
              className="text-[var(--error)] border-[var(--error)]"
              title={tTitle('common.retryConnection')}
            >
              Retry Connection
            </Button>
          ) : user ? (
            <div className="flex items-center gap-3">
              {/* Global Settings Link */}
              <Link
                to={createPageUrl("Settings")}
                className="p-2 rounded-lg transition-colors duration-200 hover:bg-[var(--surface-2)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                title={tTitle('global_settings')}
              >
                <Settings className="w-5 h-5" />
              </Link>
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-[var(--fg)]">
                  {user.full_name || user.email}
                </p>
                <p className="text-xs text-[var(--fg-muted)]">
                  {user.email}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-[var(--fg-muted)] hover:text-[var(--fg)] p-2"
                title={tTitle('common.logout')}
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile Nav */}
      <nav className="md:hidden mt-4 flex items-center gap-2">
        {menuItems.map((item) => {
          const isActive = currentPageName === item.page;
          const Icon = item.icon;

          return (
            <Link
              key={item.key}
              to={createPageUrl(item.page)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm font-medium",
                isActive 
                  ? "bg-[var(--accent)]/10 text-[var(--accent)]" 
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)]",
                isRTL && "flex-row-reverse"
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

const LayoutContent = ({ children, currentPageName }) => {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <SimpleNav currentPageName={currentPageName} />
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
};

export default function Layout({ children, currentPageName }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <LayoutContent currentPageName={currentPageName}>
          {children}
        </LayoutContent>
      </I18nProvider>
    </ThemeProvider>
  );
}

