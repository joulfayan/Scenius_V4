import React from 'react';
import { useTheme } from './ThemeProvider';
import { Sun, Moon } from 'lucide-react';
import { cn } from "@/lib/utils";

export default function ThemeToggle() {
  const { isDark, switchTheme } = useTheme();

  return (
    <button
      onClick={() => switchTheme(isDark ? 'light' : 'dark')}
      className={cn(
        "relative inline-flex items-center h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-opacity-75",
        isDark ? "bg-gray-700" : "bg-gray-200"
      )}
    >
      <span className="sr-only">Toggle theme</span>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out flex items-center justify-center",
          isDark ? "translate-x-5" : "translate-x-0"
        )}
      >
        {isDark ? (
          <Moon className="h-4 w-4 text-gray-700" />
        ) : (
          <Sun className="h-4 w-4 text-gray-500" />
        )}
      </span>
    </button>
  );
}