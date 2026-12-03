"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "../components/Header";
import Footer from "../components/Footer";
import VendorSidebar from "../components/VendorSidebar";
import { authService } from "../services/authService";
import { useLanguage } from "../context/LanguageContext";

export default function VendorReviewsPage() {
  const { isArabic, t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [ratingSummary, setRatingSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [starFilter, setStarFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadReviews = async () => {
      try {
        setLoading(true);
        const [profRes, svcRes] = await Promise.all([
          authService.getMerchantProfile().catch(() => null),
          authService.getMerchantServicesList().catch(() => null),
        ]);

        if (!active) return;

        if (profRes?.status && profRes?.data) {
          setProfile(profRes.data);
        }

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
        console.error("Vendor reviews load error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReviews();
    return () => {
      active = false;
    };
  }, []);

  const formatDate = (val) => {
    if (!val) return "N/A";
    const d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  const filteredReviews =
    starFilter === "all"
      ? reviews
      : reviews.filter((r) => Math.round(Number(r?.rating) || 0) === Number(starFilter));

  return (
    <>
      <Header />
      <div className="user-profile-wrapper" style={{ minHeight: "82vh", padding: "110px 0 60px" }}>
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-3">
              <VendorSidebar profile={profile} />
            </div>

            <div className="col-lg-9">
              <div className="user-profile-card">
                <div className="user-profile-card-header d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <div>
                    <div className="mb-1">
                      <Link href="/" className="text-decoration-none small fw-semibold" style={{ color: "#3e56f0" }}>
                        <i className={`bi ${isArabic ? "bi-arrow-right" : "bi-arrow-left"} me-1`}></i>{" "}
                        {t("reviews.backToDashboard", "Back to Dashboard")}
                      </Link>
                    </div>
                    <h4 className="user-profile-card-title mb-0">{t("reviews.allTitle", "All Customer Reviews & Ratings")}</h4>
                    <p className="text-muted small mb-0">
                      {t("reviews.allSubtitle", "Complete feedback history received from event hosts & guests")}
                    </p>
                  </div>

                  <div
                    className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill"
                    style={{ background: "#fffbeb", border: "1px solid #fde68a" }}
                  >
                    <i className="bi bi-star-fill text-warning"></i>
                    <span className="fw-bold" style={{ color: "#171925", fontSize: "15px" }}>
                      {ratingSummary.averageRating.toFixed(1)}
                    </span>
                    <span className="text-muted small">
                      ({ratingSummary.totalReviews}{" "}
                      {ratingSummary.totalReviews === 1
                        ? t("reviews.reviewSingular", "review")
                        : t("reviews.reviewPlural", "reviews")})
                    </span>
                  </div>
                </div>

                {/* Star Filter Pills */}
                {!loading && reviews.length > 0 && (
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
                    {["all", "5", "4", "3", "2", "1"].map((f) => {
                      const activeFilter = starFilter === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setStarFilter(f)}
                          className="btn btn-sm rounded-pill px-3 py-1 fw-semibold"
                          style={{
                            fontSize: "12.5px",
                            background: activeFilter ? "#3e56f0" : "#f8f9fc",
                            color: activeFilter ? "#fff" : "#4b5563",
                            border: activeFilter ? "1px solid #3e56f0" : "1px solid #e9eaf0",
                          }}
                        >
                          {f === "all" ? `${t("reviews.allFilter", "All")} (${reviews.length})` : `${f} ★`}
                        </button>
                      );
                    })}
                  </div>
                )}

                {loading ? (
                  <div className="text-center py-5 text-muted">{t("reviews.loadingAll", "Loading all reviews...")}</div>
                ) : filteredReviews.length === 0 ? (
                  <div className="text-center py-5 text-muted">
                    {reviews.length === 0
                      ? t("reviews.empty", "No customer reviews yet.")
                      : t("reviews.emptyFilter", "No reviews match this star rating.")}
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {filteredReviews.map((rev, idx) => {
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
                                    width: "38px",
                                    height: "38px",
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                    border: "1px solid #e2e8f0",
                                  }}
                                />
                              ) : (
                                <div
                                  className="d-flex align-items-center justify-content-center fw-bold"
                                  style={{
                                    width: "38px",
                                    height: "38px",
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

