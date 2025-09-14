import React from 'react';
import { useLanguage } from './LanguageProvider';
import { Globe } from 'lucide-react';

export default function LanguageToggle() {
  const { language, switchLanguage, isRTL } = useLanguage();

  const toggleLanguage = () => {
    switchLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <button
      onClick={toggleLanguage}
      className="p-2 rounded-lg hover:bg-[var(--surface-2)] transition-colors text-[var(--fg-muted)] hover:text-[var(--fg)] flex items-center gap-2"
      title="Toggle Language"
    >
      <Globe className="w-5 h-5" />
      <span className="font-mono text-sm">{language.toUpperCase()}</span>
    </button>
  );
}