import React from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Globe, Check } from 'lucide-react';
import { useI18n } from './I18nProvider';

export const LanguageToggle = () => {
  const { language, switchLanguage, t } = useI18n();

  const languages = [
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية' }
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-2 bg-[var(--surface-1)] border border-[var(--line)] text-[var(--fg)] hover:bg-[var(--surface-2)]"
        >
          <Globe className="w-4 h-4" />
          <span className="hidden sm:inline">
            {languages.find(lang => lang.code === language)?.nativeName || 'Language'}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-[var(--surface-1)] border border-[var(--line)]">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => switchLanguage(lang.code)}
            className="flex items-center justify-between cursor-pointer text-[var(--fg)] hover:bg-[var(--surface-2)]"
          >
            <div>
              <div className="font-medium">{lang.nativeName}</div>
              <div className="text-sm text-[var(--fg-muted)]">{lang.name}</div>
            </div>
            {language === lang.code && (
              <Check className="w-4 h-4 text-[var(--accent)]" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};