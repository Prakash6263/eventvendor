"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "./components/Header";
import Footer from "./components/Footer";
import VendorSidebar from "./components/VendorSidebar";
import { authService } from "./services/authService";
import { useLanguage } from "./context/LanguageContext";

export default function VendorDashboardPage() {
  const router = useRouter();
  const { isArabic, t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [servicesCount, setServicesCount] = useState(0);
  const [events, setEvents] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const localUser = authService.getUser();
    const cached = localUser?.userProfile || localUser?.merchantProfile || localUser || null;
    if (cached) setProfile(cached);

    const loadDashboard = async () => {
      try {
        const [profRes, svcRes, allEvRes, onlyEvRes, reqRes, resvEvRes] = await Promise.all([
          authService.getMerchantProfile().catch(() => null),
          authService.getMerchantServicesList().catch(() => null),
          authService.getMerchantAllEvents().catch(() => null),
          authService.getMerchantOnlyEvents().catch(() => null),
          authService.getMerchantBookingRequests().catch(() => null),
          authService.getMerchantEvents().catch(() => null),
        ]);

        if (!active) return;

        if (profRes?.status && profRes?.data) {
          setProfile(profRes.data);
        }

        // Count active merchant services
        let svcTotal = 0;
        if (Array.isArray(svcRes?.data)) {
          svcRes.data.forEach((grp) => {
            if (Array.isArray(grp?.services)) svcTotal += grp.services.length;
          });
        }
        setServicesCount(svcTotal);

        // Merge merchant events
        const evMap = new Map();
        const addEvents = (list) => {
          if (!Array.isArray(list)) return;
          list.forEach((ev) => {
            const id = String(ev?._id || ev?.id || "");
            if (id && !evMap.has(id)) evMap.set(id, ev);
          });
        };
        addEvents(allEvRes?.data);
        addEvents(onlyEvRes?.data);
        setEvents(Array.from(evMap.values()));

        // Merge reservation & service booking requests
        const rMap = new Map();
        const addReqs = (list) => {
          if (!Array.isArray(list)) return;
          list.forEach((item) => {
            const id = String(item?._id || item?.id || item?.reservationId || "");
            if (id && !rMap.has(id)) rMap.set(id, item);
          });
        };
        addReqs(reqRes?.data);
        addReqs(resvEvRes?.data);
        setReservations(Array.from(rMap.values()));

        // Fetch received ratings across parent merchant ID and all merchant service IDs
        const ratingIds = new Set();
        if (profRes?.data?._id) ratingIds.add(String(profRes.data._id));
        if (Array.isArray(svcRes?.data)) {
          svcRes.data.forEach((grp) => {
            if (Array.isArray(grp?.services)) {
              grp.services.forEach((svc) => {
                if (svc?._id) ratingIds.add(String(svc._id));
              });
            }
          });
        }

        if (ratingIds.size > 0) {
          const ratingResults = await Promise.all(
            Array.from(ratingIds).map((id) => authService.getMerchantRatings(id).catch(() => null))
          );
          if (!active) return;

          const revMap = new Map();
          ratingResults.forEach((res) => {
            const list = Array.isArray(res?.data) ? res.data : [];
            list.forEach((rev) => {
              const rid = String(rev?._id || "");
              if (rid && !revMap.has(rid)) revMap.set(rid, rev);
            });
          });

          const mergedReviews = Array.from(revMap.values()).sort(
            (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
          );
          const total = mergedReviews.length;
          const sum = mergedReviews.reduce((acc, r) => acc + (Number(r?.rating) || 0), 0);
          const avg = total > 0 ? Math.round((sum / total) * 10) / 10 : 0;

          setReviews(mergedReviews);
          setRatingSummary({ averageRating: avg, totalReviews: total });
        }
      } catch (err) {
        console.error("Vendor dashboard load error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const parseEventDate = (val) => {
    if (!val) return null;
    const str = String(val).trim();
    const dmy = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (dmy) {
      const d = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
      return isNaN(d.getTime()) ? null : d;
    }
    const parsed = new Date(str);
    return isNaN(parsed.getTime())
      ? null
      : new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  };

  const formatDate = (val) => {
    if (!val) return t("dash.dateTbd", "Date TBD");
    const d = parseEventDate(val);
    if (!d) return String(val);
    return d.toLocaleDateString(isArabic ? "ar-EG" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatStatusLabel = (raw) => {
    const key = String(raw || "pending").toLowerCase();
    const map = {
      confirmed: t("status.confirmed", "Confirmed"),
      active: t("status.active", "Active"),
      pending: t("status.pending", "Pending"),
      accepted: t("status.accepted", "Accepted"),
      rejected: t("status.rejected", "Rejected"),
      cancelled: t("status.cancelled", "Cancelled"),
      canceled: t("status.cancelled", "Cancelled"),
      completed: t("status.completed", "Completed"),
    };
    return map[key] || raw;
  };

  const todayStart = (() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  })();

  const upcomingEvents = events
    .filter((ev) => {
      const st = String(ev.status || ev.eventStatus || "").toLowerCase();
      if (["completed", "cancelled", "canceled", "rejected", "draft", "expired"].includes(st)) {
        return false;
      }
      const d = parseEventDate(ev.eventDate || ev.date);
      return d ? d >= todayStart : false;
    })
    .sort((a, b) => {
      const da = parseEventDate(a.eventDate || a.date)?.getTime() || 0;
      const db = parseEventDate(b.eventDate || b.date)?.getTime() || 0;
      return da - db;
    });

  const firstName = String(profile?.fullName || profile?.name || "Vendor").split(" ")[0];
  const displayUpcoming = upcomingEvents.slice(0, 3);
  const displayReservations = reservations.slice(0, 4);

  return (
    <>
      <Header />
      <div className="wrapper">
        <div className="hero-banner pb-5 pt-5">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-xl-8 col-lg-8 col-md-10">
                <div className="hero-banner-content">
                  <h2>Dashboard</h2>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="event-dt-block p-80">
          <div className="container">
            <div className="row g-4">
              <div className="col-lg-3">
                <VendorSidebar />
              </div>

              <div className="col-lg-9">
                <div className="user-profile-wrapper">
                  {/* Welcome Header */}
                  <div className="welcome-section flex-wrap">
                    <div>
                      <h2 style={{ fontSize: "clamp(1.2rem, 4.6vw, 1.65rem)", lineHeight: 1.25 }}>
                        Welcome back, {firstName}
                      </h2>
                      <p>Manage your services, upcoming events, and booking requests in one place.</p>
                    </div>
                    <Link href="/services" className="btn btn-primary">
                      <i className="fa-solid fa-bell-concierge me-2"></i>
                      Manage Services
                    </Link>
                  </div>

                  {/* 4 Key Stat Cards */}
                  <div className="row g-3 g-md-4">
                    <div className="col-6 col-xl-3">
                      <div
                        className="stat-card"
                        style={{ cursor: "pointer" }}
                        onClick={() => router.push("/services")}
                      >
                        <div className="stat-icon">
                          <i className="fa-solid fa-bell-concierge"></i>
                        </div>
                        <h3>{String(servicesCount).padStart(2, "0")}</h3>
                        <p>Active Services</p>
                      </div>
                    </div>

                    <div className="col-6 col-xl-3">
                      <div
                        className="stat-card"
                        style={{ cursor: "pointer" }}
                        onClick={() => router.push("/all-events")}
                      >
                        <div className="stat-icon">
                          <i className="fa-solid fa-layer-group"></i>
                        </div>
                        <h3>{String(events.length).padStart(2, "0")}</h3>
                        <p>Total Events</p>
                      </div>
                    </div>

                    <div className="col-6 col-xl-3">
                      <div
                        className="stat-card"
                        style={{ cursor: "pointer" }}
                        onClick={() => router.push("/all-events")}
                      >
                        <div className="stat-icon">
                          <i className="fa-solid fa-calendar-check"></i>
                        </div>
                        <h3>{String(upcomingEvents.length).padStart(2, "0")}</h3>
                        <p>Upcoming Events</p>
                      </div>
                    </div>

                    <div className="col-6 col-xl-3">
                      <div
                        className="stat-card"
                        style={{ cursor: "pointer" }}
                        onClick={() => router.push("/reservation-list")}
                      >
                        <div className="stat-icon">
                          <i className="fa-solid fa-ticket"></i>
                        </div>
                        <h3>{String(reservations.length).padStart(2, "0")}</h3>
                        <p>Booking Requests</p>
                      </div>
                    </div>
                  </div>

                  {/* Upcoming Events Section */}
                  <div className="section-header">
                    <h4>Upcoming Events</h4>
                    <Link href="/all-events" className="view-all text-decoration-none">
                      View All <i className="bi bi-arrow-right ms-1"></i>
                    </Link>
                  </div>

                  {loading ? (
                    <div className="content-card text-center py-5">
                      <div className="spinner-border text-primary" role="status" />
                      <p className="text-muted small mt-2 mb-0">Loading dashboard...</p>
                    </div>
                  ) : displayUpcoming.length === 0 ? (
                    <div
                      className="content-card text-center py-4"
                      style={{ background: "#ffffff" }}
                    >
                      <i
                        className="bi bi-calendar2-x text-primary"
                        style={{ fontSize: "28px", opacity: 0.7 }}
                      ></i>
                      <h6 className="fw-bold mt-2 mb-1" style={{ color: "#171925", fontSize: "14px" }}>
                        No upcoming events found
                      </h6>
                      <p className="small text-muted mb-0">
                        Scheduled customer events will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="row g-3">
                      {displayUpcoming.map((ev) => {
                        const evId = ev._id || ev.id;
                        const title = ev.eventTitle || ev.title || "Customer Event";
                        const venue =
                          ev.serviceLocationId?.addressName ||
                          ev.address?.city ||
                          ev.location ||
                          "Venue TBD";
                        const imgSrc = ev.image || ev.eventImage || ev.coverPhoto || "";
                        return (
                          <div
                            key={evId}
                            className="col-md-6 col-xl-4"
                            style={{ cursor: "pointer" }}
                            onClick={() => router.push(`/vendor-event-details?id=${evId}`)}
                          >
                            <div
                              className="bg-white h-100 overflow-hidden"
                              style={{
                                border: "1px solid #e9eaf0",
                                borderRadius: "16px",
                                transition: "transform 0.2s ease",
                              }}
                            >
                              <div
                                className="position-relative"
                                style={{ height: "150px", background: "#f0efff" }}
                              >
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={title}
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  />
                                ) : (
                                  <div className="w-100 h-100 d-flex align-items-center justify-content-center text-primary">
                                    <i className="bi bi-calendar-event fs-2"></i>
                                  </div>
                                )}
                                <span
                                  style={{
                                    position: "absolute",
                                    top: "10px",
                                    left: "10px",
                                    background: "#ffffff",
                                    color: "#16a34a",
                                    padding: "4px 10px",
                                    borderRadius: "999px",
                                    fontSize: "10.5px",
                                    fontWeight: 700,
                                  }}
                                >
                                  Upcoming
                                </span>
                              </div>
                              <div className="p-3">
                                <h6
                                  className="fw-bold text-truncate mb-2"
                                  style={{ color: "#171925", fontSize: "15px" }}
                                >
                                  {title}
                                </h6>
                                <div className="small text-muted mb-1 d-flex align-items-center gap-2">
                                  <i className="bi bi-calendar3 text-primary flex-shrink-0"></i>
                                  <span>{formatDate(ev.eventDate || ev.date)}</span>
                                </div>
                                <div className="small text-muted text-truncate d-flex align-items-center gap-2">
                                  <i className="bi bi-geo-alt text-primary flex-shrink-0"></i>
                                  <span className="text-truncate">{venue}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Recent Reservation Requests */}
                  <div className="section-header">
                    <h4>{t("dash.recentBookings", "Recent Booking Requests")}</h4>
                    <Link
                      href="/reservation-list"
                      className="view-all text-decoration-none d-inline-flex align-items-center gap-1"
                    >
                      <span>{t("dash.viewAll", "View All")}</span>
                      <i className="bi bi-arrow-right"></i>
                    </Link>
                  </div>

                  {displayReservations.length === 0 ? (
                    <div className="content-card text-center py-4">
                      <i className="bi bi-inbox text-muted" style={{ fontSize: "30px", opacity: 0.55 }}></i>
                      <p className="small text-muted mb-0 mt-2">{t("dash.noBookings", "No reservation requests yet")}</p>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {displayReservations.map((req) => {
                        const rId = req._id || req.id || req.reservationId;
                        const evTitle =
                          req.eventId?.eventTitle ||
                          req.eventTitle ||
                          req.userId?.fullName ||
                          "Booking Request";
                        const st = String(req.status || "Pending");
                        const isOk = ["confirmed", "accepted", "active"].includes(st.toLowerCase());
                        const isBad = ["rejected", "cancelled", "canceled"].includes(st.toLowerCase());
                        return (
                          <div
                            key={rId}
                            className="bg-white p-3 d-flex align-items-center justify-content-between gap-3 flex-wrap"
                            style={{
                              border: "1px solid #e9eaf0",
                              borderRadius: "14px",
                            }}
                          >
                            <div>
                              <h6 className="fw-bold mb-1" style={{ color: "#171925", fontSize: "14.5px" }}>
                                {evTitle}
                              </h6>
                              <div className="small text-muted d-flex align-items-center gap-2">
                                <i className="bi bi-calendar3 text-primary flex-shrink-0"></i>
                                <span>{formatDate(req.eventDate || req.eventId?.eventDate || req.createdAt)}</span>
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <span
                                className="px-3 py-1 rounded-pill fw-semibold"
                                style={{
                                  fontSize: "11.5px",
                                  background: isOk ? "#dcfce7" : isBad ? "#fee2e2" : "#f0efff",
                                  color: isOk ? "#15803d" : isBad ? "#dc2626" : "#3e56f0",
                                }}
                              >
                                {formatStatusLabel(st)}
                              </span>
                              <button
                                type="button"
                                onClick={() => router.push(`/vendor-reservation-details?id=${rId}`)}
                                className="btn btn-sm btn-primary px-3"
                                style={{ borderRadius: "8px", fontSize: "12px" }}
                              >
                                {t("dash.view", "View")}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Customer Reviews & Ratings */}
            <div className="col-lg-12 mt-4">
              <div className="user-profile-card">
                <div className="user-profile-card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <h4 className="user-profile-card-title mb-0">{t("reviews.title", "Customer Reviews & Ratings")}</h4>
                    <p className="text-muted small mb-0">
                      {t("reviews.subtitle", "Feedback and star ratings received from event hosts & guests")}
                    </p>
                  </div>
                  <div className="d-flex align-items-center gap-3 flex-wrap">
                    <div
                      className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill"
                      style={{ background: "#fffbeb", border: "1px solid #fde68a" }}
                    >
                      <i className="bi bi-star-fill text-warning"></i>
                      <span className="fw-bold" style={{ color: "#171925", fontSize: "14px" }}>
                        {ratingSummary.averageRating.toFixed(1)}
                      </span>
                      <span className="text-muted small">
                        ({ratingSummary.totalReviews}{" "}
                        {ratingSummary.totalReviews === 1
                          ? t("reviews.reviewSingular", "review")
                          : t("reviews.reviewPlural", "reviews")})
                      </span>
                    </div>
                    <Link href="/reviews" className="view-all text-decoration-none fw-semibold" style={{ fontSize: "13.5px" }}>
                      {t("reviews.seeAll", "See All")} <i className="bi bi-arrow-right ms-1"></i>
                    </Link>
                  </div>
                </div>

                {loading ? (
                  <div className="text-center py-4 text-muted">{t("reviews.loading", "Loading reviews...")}</div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-4 text-muted">
                    {t("reviews.empty", "No customer reviews yet.")}
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {reviews.slice(0, 5).map((rev, idx) => {
                      const rId = rev?._id || `rev-${idx}`;
                      const reviewerName = rev?.userId?.fullName || t("reviews.customerFallback", "Customer");
                      const reviewerPic = rev?.userId?.profilePic || "";
                      const stars = Math.max(0, Math.min(5, Math.round(Number(rev?.rating) || 0)));
                      const initial = reviewerName.charAt(0).toUpperCase();

                      return (
                        <div
                          key={rId}
                          className="p-3"
                          style={{
                            background: "#f8f9fc",
                            border: "1px solid #e9eaf0",
                            borderRadius: "14px",
                          }}
                        >
                          <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              {reviewerPic ? (
                                <img
                                  src={reviewerPic}
                                  alt={reviewerName}
                                  style={{
                                    width: "36px",
                                    height: "36px",
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                    border: "1px solid #e2e8f0",
                                  }}
                                />
                              ) : (
                                <div
                                  className="d-flex align-items-center justify-content-center fw-bold"
                                  style={{
                                    width: "36px",
                                    height: "36px",
                                    borderRadius: "50%",
                                    background: "#f0efff",
                                    color: "#3e56f0",
                                    fontSize: "14px",
                                  }}
                                >
                                  {initial}
                                </div>
                              )}
                              <div>
                                <h6 className="fw-bold mb-0" style={{ color: "#171925", fontSize: "14px" }}>
                                  {reviewerName}
                                </h6>
                                <div className="small text-muted" style={{ fontSize: "12px" }}>
                                  {formatDate(rev?.createdAt)}
                                </div>
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-1">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <i
                                  key={n}
                                  className={`bi ${n <= stars ? "bi-star-fill text-warning" : "bi-star text-muted"}`}
                                  style={{ fontSize: "13px" }}
                                ></i>
                              ))}
                              <span className="ms-1 fw-semibold small" style={{ color: "#171925" }}>
                                {Number(rev?.rating || 0).toFixed(1)}
                              </span>
                            </div>
                          </div>
                          {rev?.comment ? (
                            <p className="mb-0 text-secondary" style={{ fontSize: "13.5px", lineHeight: 1.5 }}>
                              {rev.comment}
                            </p>
                          ) : (
                            <p className="mb-0 text-muted fst-italic" style={{ fontSize: "13px" }}>
                              {t("reviews.noComment", "No written comment provided.")}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
