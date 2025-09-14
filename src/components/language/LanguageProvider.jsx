import React, { createContext, useContext, useState, useEffect } from 'react';
import { useI18n } from '../i18n/I18nProvider';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context) return context;
  
  // Fallback to i18n provider if available
  const i18nContext = useI18n();
  if (i18nContext) {
    return {
      language: i18nContext.language,
      isRTL: i18nContext.isRTL,
      switchLanguage: i18nContext.switchLanguage,
      translate: i18nContext.t,
      t: i18nContext.t,
      rtlClass: i18nContext.rtlClass
    };
  }
  
  throw new Error('useLanguage must be used within a LanguageProvider or I18nProvider');
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState('en');
  const [isRTL, setIsRTL] = useState(false);

  useEffect(() => {
    const savedLanguage = localStorage.getItem('app-language') || 'en';
    setLanguage(savedLanguage);
    setIsRTL(savedLanguage === 'ar');
    
    // Update document attributes
    document.documentElement.lang = savedLanguage;
    document.documentElement.dir = savedLanguage === 'ar' ? 'rtl' : 'ltr';
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    localStorage.setItem('app-language', language);
  }, [language, isRTL]);

  const switchLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    setIsRTL(newLanguage === 'ar');
  };

  // Basic translation function (fallback)
  const translate = (key, variables = {}) => {
    // This is a basic implementation - in production, use the full i18n system
    const translations = {
      en: {
        'welcome_back': 'Welcome back',
        'dashboard': 'Dashboard',
        'projects': 'Projects',
        'new_project': 'New Project'
      },
      ar: {
        'welcome_back': 'مرحباً بعودتك',
        'dashboard': 'لوحة القيادة', 
        'projects': 'المشاريع',
        'new_project': 'مشروع جديد'
      }
    };

    const value = translations[language]?.[key] || translations.en?.[key] || key;
    
    // Simple variable interpolation
    return value.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
      return variables[varName] !== undefined ? variables[varName] : match;
    });
  };

  const getScriptEditorClass = () => {
    return isRTL ? 'script-editor-rtl' : 'script-editor-ltr';
  };

  const rtlClass = (ltrClass, rtlClass) => {
    return isRTL ? rtlClass : ltrClass;
  };

  const value = {
    language,
    isRTL,
    switchLanguage,
    translate,
    t: translate,
    getScriptEditorClass,
    rtlClass
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// CSS for RTL support
const fontStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Amiri:wght@400;700&family=Special+Elite&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap');
  
  body {
    transition: font-family 0.3s ease;
  }
  
  [dir="rtl"] {
    font-family: 'Noto Sans Arabic', Arial, sans-serif;
  }
  
  [dir="ltr"] {
    font-family: 'Inter', Arial, sans-serif;
  }
  
  .script-editor-rtl {
    font-family: 'Amiri', 'Times New Roman', serif;
    text-align: right;
    direction: rtl;
  }
  
  .script-editor-ltr {
    font-family: 'Special Elite', 'Courier New', monospace;
    text-align: left;
    direction: ltr;
  }
  
  /* RTL-specific adjustments */
  [dir="rtl"] .flex-row-reverse {
    flex-direction: row-reverse;
  }
  
  [dir="rtl"] .text-left {
    text-align: right;
  }
  
  [dir="rtl"] .text-right {
    text-align: left;
  }
  
  [dir="rtl"] .ml-auto {
    margin-left: 0;
    margin-right: auto;
  }
  
  [dir="rtl"] .mr-auto {
    margin-right: 0;
    margin-left: auto;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const existingStyle = document.getElementById('language-styles');
  if (!existingStyle) {
    const styleElement = document.createElement('style');
    styleElement.id = 'language-styles';
    styleElement.textContent = fontStyle;
    document.head.appendChild(styleElement);
  }
}