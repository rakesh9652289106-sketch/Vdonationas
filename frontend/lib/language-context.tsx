'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Language, translations } from './translations';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations['en']) => string;
  isTelugu: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const saved = localStorage.getItem('vasavi_lang') as Language;
    if (saved === 'en' || saved === 'te') {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('vasavi_lang', lang);
  }, []);

  const t = useCallback((key: keyof typeof translations['en']): string => {
    return translations[language][key] || translations['en'][key] || String(key);
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t,
    isTelugu: language === 'te',
  }), [language, setLanguage, t]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    // Fallback for non-wrapped components
    return {
      language: 'en' as Language,
      setLanguage: () => {},
      t: (key: keyof typeof translations['en']) => translations['en'][key] || String(key),
      isTelugu: false,
    };
  }
  return context;
}
