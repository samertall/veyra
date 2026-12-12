'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import en, { type Dict } from './en';
import ar from './ar';
import es from './es';
import ru from './ru';
import uk from './uk';

export type Lang = 'en' | 'ar' | 'es' | 'ru' | 'uk';
export type Theme = 'light' | 'dark' | 'system';

export const LANGS: { code: Lang; label: string; dir: 'ltr' | 'rtl'; locale: string }[] = [
  { code: 'en', label: 'English', dir: 'ltr', locale: 'en-US' },
  { code: 'ar', label: 'العربية', dir: 'rtl', locale: 'ar' },
  { code: 'es', label: 'Español', dir: 'ltr', locale: 'es-ES' },
  { code: 'ru', label: 'Русский', dir: 'ltr', locale: 'ru-RU' },
  { code: 'uk', label: 'Українська', dir: 'ltr', locale: 'uk-UA' },
];

const DICTS: Record<Lang, Dict> = { en, ar, es, ru, uk };

interface Ctx {
  lang: Lang;
  theme: Theme;
  t: (key: keyof Dict | string, vars?: Record<string, string | number>) => string;
  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  locale: string;
}

const I18nCtx = createContext<Ctx>(null as unknown as Ctx);
export const useI18n = () => useContext(I18nCtx);

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

export function I18nProvider({ initialLang, initialTheme, children }: { initialLang: Lang; initialTheme: Theme; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [theme, setThemeState] = useState<Theme>(initialTheme);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    setCookie('lang', l);
    const meta = LANGS.find((x) => x.code === l)!;
    document.documentElement.lang = l;
    document.documentElement.dir = meta.dir;
  }, []);

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th);
    setCookie('theme', th);
    if (th === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', th);
  }, []);

  useEffect(() => {
    const meta = LANGS.find((x) => x.code === lang)!;
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
  }, [lang]);

  const value = useMemo<Ctx>(() => {
    const dict = DICTS[lang];
    return {
      lang,
      theme,
      setLang,
      setTheme,
      locale: LANGS.find((x) => x.code === lang)!.locale,
      t: (key, vars) => {
        let s = (dict as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
        return s;
      },
    };
  }, [lang, theme, setLang, setTheme]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}
