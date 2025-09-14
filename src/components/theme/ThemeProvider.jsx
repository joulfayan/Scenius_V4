import React, { createContext, useContext, useState, useEffect } from 'react';
import { categoryColors, getCategoryClassNames } from './theme';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const themeTokens = `
:root {
  --radii-card: 16px;
  --radii-pill: 999px;
  --shadow-0: 0 0 0 rgba(0,0,0,0);
  --shadow-1: 0 6px 16px rgba(0,0,0,.08);
  --shadow-2: 0 10px 26px rgba(0,0,0,.12);
  --shadow-1-dark: 0 6px 16px rgba(0,0,0,.35);
  --shadow-2-dark: 0 10px 28px rgba(0,0,0,.45);
  --blur-sm: saturate(120%) blur(6px);
}

.theme-light {
  --bg: #F4F2EF;
  --surface-1: #FFFFFF;
  --surface-2: #F7F6F4;
  --line: #E7E3DE;
  --fg: #101214;
  --fg-muted: #5C626A;
  --accent: #60A64B;
  --accent-2: #7C4DFF;
  --ok: #3BB273;
  --warn: #E9B200;
  --error: #E05252;
  --glow: 0 0 24px rgba(124,77,255,.18);
  --shadow-card: var(--shadow-1);
}

.theme-dark {
  --bg: #0F1216;
  --surface-1: #171C22;
  --surface-2: #1D232B;
  --line: #242B34;
  --fg: #EDEFF2;
  --fg-muted: #A8B0BA;
  --accent: #8DD56A;
  --accent-2: #7C9BFF;
  --ok: #6ED58A;
  --warn: #F4C84A;
  --error: #FF6B6B;
  --glow: 0 0 24px rgba(125,155,255,.18);
  --shadow-card: var(--shadow-1-dark);
}

/* Global base styles */
* {
  transition: background-color 0.15s, color 0.15s, border-color 0.15s;
}

body {
  background-color: var(--bg);
  color: var(--fg);
}

/* Override third-party component defaults */
.react-datepicker {
  background-color: var(--surface-1) !important;
  border: 1px solid var(--line) !important;
  color: var(--fg) !important;
}

.react-datepicker__header {
  background-color: var(--surface-2) !important;
  border-bottom: 1px solid var(--line) !important;
  color: var(--fg) !important;
}

.react-datepicker__day {
  color: var(--fg) !important;
}

.react-datepicker__day:hover {
  background-color: var(--surface-2) !important;
}

.react-datepicker__day--selected {
  background-color: var(--accent) !important;
  color: var(--surface-1) !important;
}

/* Tooltip overrides */
.tooltip {
  background-color: var(--surface-1) !important;
  color: var(--fg) !important;
  border: 1px solid var(--line) !important;
}

/* Popover overrides */
.popover-content {
  background-color: var(--surface-1) !important;
  border: 1px solid var(--line) !important;
  color: var(--fg) !important;
}

/* Chart overrides */
.recharts-cartesian-grid-horizontal line,
.recharts-cartesian-grid-vertical line {
  stroke: var(--line) !important;
}

.recharts-text {
  fill: var(--fg-muted) !important;
}

/* Code block overrides */
pre, code {
  background-color: var(--surface-2) !important;
  color: var(--fg) !important;
  border: 1px solid var(--line) !important;
}

/* Scrollbar theming */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: var(--surface-2);
}

::-webkit-scrollbar-thumb {
  background: var(--line);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: var(--fg-muted);
}
`;

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('system');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'system';
    setTheme(savedTheme);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    root.classList.remove('theme-light', 'theme-dark');
    root.classList.add(isDark ? 'theme-dark' : 'theme-light');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const switchTheme = (newTheme) => {
    if (['light', 'dark', 'system'].includes(newTheme)) {
      setTheme(newTheme);
    }
  };
  
  const isDark = theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const value = {
    theme,
    switchTheme,
    isDark,
    categoryColors,
    getCategoryClassNames
  };

  return (
    <ThemeContext.Provider value={value}>
      <style>{themeTokens}</style>
      {children}
    </ThemeContext.Provider>
  );
};