import React, { createContext, useContext, useState, useEffect } from 'react';
import { createTranslationFunction, translations } from './translations';

const I18nContext = createContext();

export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};

// Title humanization utility
const ACRONYMS = new Set(["AV", "VFX", "SFX", "AI", "DP", "GPS", "CGI", "ADR"]);
const SMALL_WORDS = new Set(["of", "and", "or", "to", "for", "in", "on", "by", "with", "a", "an", "the"]);

export function humanizeTitle(raw, locale = "en") {
  if (!raw || typeof raw !== 'string') return "";
  
  // 1) Remove underscores, normalize spaces
  const cleanedBase = raw.replace(/_/g, " ").replace(/\s+/g, " ").trim();
  
  // 2) Drop trailing "Nav" only if it's the last word (avoid touching "Navigation")
  const cleaned = cleanedBase.replace(/\s+nav$/i, "").trim();
  
  // 3) Arabic: don't title-case; just return cleaned
  if (locale === "ar") return cleaned;
  
  // 4) Title Case for English-like strings
  const words = cleaned.split(" ");
  return words
    .map((word, index) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export const I18nProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');
  const [isRTL, setIsRTL] = useState(false);

  useEffect(() => {
    // Load saved language preference
    const savedLanguage = localStorage.getItem('app-language') || 'en';
    setLanguage(savedLanguage);
    setIsRTL(savedLanguage === 'ar');
  }, []);

  useEffect(() => {
    // Update document attributes
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    
    // Load appropriate fonts
    const existingFontLink = document.getElementById('i18n-fonts');
    if (existingFontLink) {
      existingFontLink.remove();
    }

    const fontLink = document.createElement('link');
    fontLink.id = 'i18n-fonts';
    fontLink.rel = 'stylesheet';
    
    if (language === 'ar') {
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&family=Amiri:wght@400;700&display=swap';
      document.body.style.fontFamily = '"Noto Sans Arabic", "Arial", sans-serif';
    } else {
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Special+Elite&display=swap';
      document.body.style.fontFamily = '"Inter", "Arial", sans-serif';
    }
    
    document.head.appendChild(fontLink);
    
    // Save preference
    localStorage.setItem('app-language', language);
  }, [language, isRTL]);

  const switchLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    setIsRTL(newLanguage === 'ar');
  };

  const t = createTranslationFunction(language);

  // New tTitle function that wraps t and humanizeTitle
  const tTitle = (key, variables = {}) => {
    const translatedString = t(key, variables);
    return humanizeTitle(translatedString, language);
  };

  // Helper function for conditional RTL classes
  const rtlClass = (ltrClass, rtlClass) => {
    return isRTL ? rtlClass : ltrClass;
  };

  const value = {
    language,
    isRTL,
    switchLanguage,
    t,
    tTitle, // Expose the new function
    rtlClass,
    translations: translations[language] || translations.en
  };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};