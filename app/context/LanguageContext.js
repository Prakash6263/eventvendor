"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";

const TRANSLATIONS = {
  en: {
    "nav.home": "Home",
    "nav.upcoming": "Upcoming",
    "nav.reservations": "Reservations",
    "nav.profile": "Profile",
    "nav.logout": "Logout",
    "nav.login": "Login",
    "side.dashboard": "Dashboard",
    "side.profile": "Profile",
    "side.services": "My Services",
    "side.allEvents": "All Events",
    "side.reservationList": "Reservation list",
    "side.notifications": "Notifications",
    "side.changePassword": "Change Password",
  },
  ar: {
    "nav.home": "الرئيسية",
    "nav.upcoming": "القادمة",
    "nav.reservations": "الحجوزات",
    "nav.profile": "الملف الشخصي",
    "nav.logout": "تسجيل الخروج",
    "nav.login": "تسجيل الدخول",
    "side.dashboard": "لوحة التحكم",
    "side.profile": "الملف الشخصي",
    "side.services": "خدماتي",
    "side.allEvents": "جميع الفعاليات",
    "side.reservationList": "قائمة الحجوزات",
    "side.notifications": "الإشعارات",
    "side.changePassword": "تغيير كلمة المرور",
  },
};

const LanguageContext = createContext({
  lang: "en",
  isArabic: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (key, fallback) => fallback || key,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("eventuna_lang");
      if (saved === "ar" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
        document.documentElement.dir = saved === "ar" ? "rtl" : "ltr";
      }
    } catch {}
  }, []);

  const setLang = useCallback((nextLang) => {
    const normalized = nextLang === "ar" ? "ar" : "en";
    setLangState(normalized);
    try {
      localStorage.setItem("eventuna_lang", normalized);
      document.documentElement.lang = normalized;
      document.documentElement.dir = normalized === "ar" ? "rtl" : "ltr";
      window.dispatchEvent(new CustomEvent("eventuna-lang-change", { detail: normalized }));
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "ar" ? "en" : "ar");
  }, [lang, setLang]);

  const t = useCallback(
    (key, fallback) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      return dict[key] || TRANSLATIONS.en[key] || fallback || key;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, isArabic: lang === "ar", setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
