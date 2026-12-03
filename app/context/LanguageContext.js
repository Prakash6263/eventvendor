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
    "side.deleteAccount": "Delete Account",
    "reviews.title": "Customer Reviews & Ratings",
    "reviews.allTitle": "All Customer Reviews & Ratings",
    "reviews.subtitle": "Feedback and star ratings received from event hosts & guests",
    "reviews.allSubtitle": "Complete feedback history received from event hosts & guests",
    "reviews.seeAll": "See All",
    "reviews.backToDashboard": "Back to Dashboard",
    "reviews.reviewSingular": "review",
    "reviews.reviewPlural": "reviews",
    "reviews.loading": "Loading reviews...",
    "reviews.loadingAll": "Loading all reviews...",
    "reviews.empty": "No customer reviews yet.",
    "reviews.emptyFilter": "No reviews match this star rating.",
    "reviews.noComment": "No written comment provided.",
    "reviews.allFilter": "All",
    "reviews.customerFallback": "Customer",
    "dash.recentBookings": "Recent Booking Requests",
    "dash.viewAll": "View All",
    "dash.view": "View",
    "dash.noBookings": "No reservation requests yet",
    "status.confirmed": "Confirmed",
    "status.active": "Active",
    "status.pending": "Pending",
    "status.accepted": "Accepted",
    "status.rejected": "Rejected",
    "status.cancelled": "Cancelled",
    "status.completed": "Completed",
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
    "side.deleteAccount": "حذف الحساب",
    "reviews.title": "تقييمات ومراجعات العملاء",
    "reviews.allTitle": "جميع تقييمات ومراجعات العملاء",
    "reviews.subtitle": "التقييمات والملاحظات المستلمة من منظمي الفعاليات والضيوف",
    "reviews.allSubtitle": "سجل التقييمات والملاحظات الكامل من منظمي الفعاليات والضيوف",
    "reviews.seeAll": "عرض الكل",
    "reviews.backToDashboard": "العودة إلى لوحة التحكم",
    "reviews.reviewSingular": "تقييم",
    "reviews.reviewPlural": "تقييمات",
    "reviews.loading": "جاري تحميل التقييمات...",
    "reviews.loadingAll": "جاري تحميل جميع التقييمات...",
    "reviews.empty": "لا توجد تقييمات من العملاء بعد.",
    "reviews.emptyFilter": "لا توجد تقييمات تطابق هذا التصنيف.",
    "reviews.noComment": "لم يتم كتابة تعليق.",
    "reviews.allFilter": "الكل",
    "reviews.customerFallback": "عميل",
    "dash.recentBookings": "أحدث طلبات الحجز",
    "dash.viewAll": "عرض الكل",
    "dash.view": "عرض",
    "dash.noBookings": "لا توجد طلبات حجز بعد",
    "status.confirmed": "مؤكد",
    "status.active": "نشط",
    "status.pending": "قيد الانتظار",
    "status.accepted": "مقبول",
    "status.rejected": "مرفوض",
    "status.cancelled": "ملغي",
    "status.completed": "مكتمل",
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

