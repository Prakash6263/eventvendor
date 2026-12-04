"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { FaBell } from "react-icons/fa6";
import { authService } from "../services/authService";
import { useLanguage } from "../context/LanguageContext";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, toggleLang, t } = useLanguage();
  const [offcanvasOpen, setOffcanvasOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const handleCount = (e) => {
      setPendingCount(e.detail?.pendingCount || 0);
    };
    if (typeof window !== "undefined") {
      setPendingCount(window.__merchantPendingCount || 0);
      window.addEventListener("merchant-pending-count", handleCount);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("merchant-pending-count", handleCount);
      }
    };
  }, []);

  useEffect(() => {
    const checkAuth = () => {
      setIsLoggedIn(authService.isLoggedIn());
      setUserInfo(authService.getUser());
    };
    checkAuth();

    window.addEventListener("merchant-auth-change", checkAuth);
    window.addEventListener("merchant-auth-expired", checkAuth);
    return () => {
      window.removeEventListener("merchant-auth-change", checkAuth);
      window.removeEventListener("merchant-auth-expired", checkAuth);
    };
  }, [pathname]);

  const toggleOffcanvas = () => {
    setOffcanvasOpen(!offcanvasOpen);
  };

  const handleLogout = async () => {
    await authService.logout();
    setIsLoggedIn(false);
    setUserInfo(null);
    router.replace("/login");
  };

  const isActive = (path) => pathname === path;

  return (
    <header className="header">
      <div className="header-inner">
        <nav className="navbar navbar-expand-lg bg-barren barren-head navbar fixed-top justify-content-sm-start pt-0 pb-0">
          <div className="container">
            <button
              className="navbar-toggler"
              type="button"
              onClick={toggleOffcanvas}
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon">
                <i className="fa-solid fa-bars"></i>
              </span>
            </button>
            <Link className="navbar-brand order-1 order-lg-0 ml-lg-0 ml-2 me-auto" href="/">
              <div className="res-main-logo">
                <img src="/images/logo.png" alt="Logo" />
              </div>
              <div className="main-logo" id="logo">
                <img src="/images/logo.png" alt="Logo" />
                <img className="logo-inverse" src="/images/logo.png" alt="Logo" />
              </div>
            </Link>

            {/* Offcanvas Navbar */}
            <div
              className={`offcanvas offcanvas-start ${offcanvasOpen ? "show" : ""}`}
              tabIndex="-1"
              id="offcanvasNavbar"
              aria-labelledby="offcanvasNavbarLabel"
              style={{ visibility: offcanvasOpen ? "visible" : "hidden" }}
            >
              <div className="offcanvas-header">
                <div className="offcanvas-logo" id="offcanvasNavbarLabel">
                  <img src="/images/logo.png" alt="Logo" />
                </div>
                <button
                  type="button"
                  className="close-btn"
                  onClick={toggleOffcanvas}
                  aria-label="Close"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
              <div className="offcanvas-body">
                <ul className="navbar-nav justify-content-end flex-grow-1 pe_5">
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isActive("/") ? "active" : ""}`}
                      href="/"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      {t("nav.home")}
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isActive("/all-events") ? "active" : ""}`}
                      href="/all-events"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      {t("nav.upcoming")}
                    </Link>
                  </li>
                  <li className="nav-item">
                    <Link
                      className={`nav-link ${isActive("/reservation-list") ? "active" : ""}`}
                      href="/reservation-list"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      {t("nav.reservations")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none mt-2 pt-2 border-top">
                    <Link
                      className={`nav-link ${isActive("/vendor-profile") ? "active" : ""}`}
                      href="/vendor-profile"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      <i className="fa-solid fa-user me-2 text-primary"></i>
                      {t("side.profile")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none">
                    <Link
                      className={`nav-link ${isActive("/services") ? "active" : ""}`}
                      href="/services"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      <i className="fa-solid fa-briefcase me-2 text-primary"></i>
                      {t("side.services")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none">
                    <Link
                      className={`nav-link ${isActive("/notifications") ? "active" : ""}`}
                      href="/notifications"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      <i className="fa-solid fa-bell me-2 text-primary"></i>
                      {t("side.notifications")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none">
                    <Link
                      className={`nav-link ${isActive("/reviews") ? "active" : ""}`}
                      href="/reviews"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      <i className="fa-solid fa-star me-2 text-warning"></i>
                      {t("reviews.title", "Customer Reviews & Ratings")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none">
                    <Link
                      className={`nav-link ${isActive("/change-password") ? "active" : ""}`}
                      href="/change-password"
                      onClick={() => setOffcanvasOpen(false)}
                    >
                      <i className="fa-solid fa-key me-2 text-primary"></i>
                      {t("side.changePassword")}
                    </Link>
                  </li>
                  <li className="nav-item d-lg-none mt-2 pt-2 border-top">
                    <button
                      type="button"
                      onClick={() => {
                        toggleLang();
                        setOffcanvasOpen(false);
                      }}
                      className="nav-link btn btn-link text-start w-100 d-flex align-items-center justify-content-between text-decoration-none"
                    >
                      <span>
                        <i className="fa-solid fa-globe me-2 text-primary"></i>
                        {lang === "ar" ? "Language: العربية" : "Language: English"}
                      </span>
                      <span className="badge rounded-pill bg-primary-subtle text-primary px-2 py-1" style={{ fontSize: "11px" }}>
                        {lang === "ar" ? "EN" : "عربي"}
                      </span>
                    </button>
                  </li>
                </ul>
              </div>
              <div className="offcanvas-footer">
                <div className="offcanvas-social">
                  <h5>Follow Us</h5>
                  <ul className="social-links">
                    <li>
                      <a href="#" className="social-link">
                        <i className="fab fa-facebook-square"></i>
                      </a>
                    </li>
                    <li>
                      <a href="#" className="social-link">
                        <i className="fab fa-instagram"></i>
                      </a>
                    </li>
                    <li>
                      <a href="#" className="social-link">
                        <i className="fab fa-twitter"></i>
                      </a>
                    </li>
                    <li>
                      <a href="#" className="social-link">
                        <i className="fab fa-linkedin-in"></i>
                      </a>
                    </li>
                    <li>
                      <a href="#" className="social-link">
                        <i className="fab fa-youtube"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {offcanvasOpen && (
              <div
                className="offcanvas-backdrop fade show"
                onClick={toggleOffcanvas}
                style={{ zIndex: 1040 }}
              ></div>
            )}

            <div className="right-header order-2">
              <ul className="align-self-stretch d-flex align-items-center m-0 list-unstyled" style={{ gap: "8px" }}>
                <li className="d-none d-lg-block">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="btn btn-sm btn-light border rounded-pill px-3 py-1 fw-semibold d-inline-flex align-items-center"
                    style={{ fontSize: "12.5px", borderColor: "#cbd5e1", color: "#1e293b", gap: "5px", height: "38px" }}
                    title={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
                  >
                    <i className="fa-solid fa-globe text-primary" style={{ fontSize: "12px" }}></i>
                    <span>{lang === "ar" ? "EN" : "عربي"}</span>
                  </button>
                </li>
                {isLoggedIn ? (
                  <li className="d-flex align-items-center gap-2">
                    <Link
                      href="/notifications"
                      title="Notifications"
                      style={{
                        position: "relative",
                        width: "38px",
                        height: "38px",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                        background: isActive("/notifications") ? "#3e56f0" : "#ffffff",
                        color: isActive("/notifications") ? "#ffffff" : "#475569",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textDecoration: "none",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive("/notifications")) {
                          e.currentTarget.style.background = "#f1f5f9";
                          e.currentTarget.style.borderColor = "#cbd5e1";
                          e.currentTarget.style.color = "#0f172a";
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive("/notifications")) {
                          e.currentTarget.style.background = "#ffffff";
                          e.currentTarget.style.borderColor = "#e2e8f0";
                          e.currentTarget.style.color = "#475569";
                        }
                      }}
                    >
                      <FaBell size={16} />
                      {pendingCount > 0 && (
                        <span
                          style={{
                            position: "absolute",
                            top: "-4px",
                            right: "-4px",
                            minWidth: "18px",
                            height: "18px",
                            padding: "0 4px",
                            borderRadius: "999px",
                            background: "#ef4444",
                            color: "#ffffff",
                            fontSize: "10px",
                            fontWeight: "700",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow: "0 0 0 2px #ffffff",
                          }}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </Link>
                    <Link href="/vendor-profile" className="create-btn btn-hover">
                      <i className="fa-solid fa-user me-1"></i>
                      <span>{t("nav.profile")}</span>
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="create-btn btn-hover border-0"
                      style={{ cursor: "pointer" }}
                    >
                      <i className="fa-solid fa-right-from-bracket me-1"></i>
                      <span>{t("nav.logout")}</span>
                    </button>
                  </li>
                ) : (
                  <li>
                    <Link href="/login" className="create-btn btn-hover">
                      <i className="fa-solid fa-user me-1"></i>
                      <span>{t("nav.login")}</span>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </nav>
        <div className={`overlay ${offcanvasOpen ? "active" : ""}`} onClick={toggleOffcanvas}></div>
      </div>
    </header>
  );
}
