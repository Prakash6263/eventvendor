"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import Header from "../components/Header";
import Footer from "../components/Footer";
import VendorSidebar from "../components/VendorSidebar";
import { authService } from "../services/authService";

export default function VendorProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    dob: "",
    gender: "",
    phoneDisplay: "",
  });

  const formatPhone = (cc, ph) => {
    const cleanPh = String(ph || "").trim();
    const cleanCc = String(cc || "").trim();
    if (!cleanPh) return "";
    if (cleanPh.startsWith("+") || (cleanCc && cleanPh.startsWith(cleanCc.replace(/^\+/, "")))) {
      return cleanPh.startsWith("+") ? cleanPh : `+${cleanPh}`;
    }
    return cleanCc ? `${cleanCc} ${cleanPh}` : cleanPh;
  };

  const applyProfileData = (p, fallbackUser) => {
    if (!p && !fallbackUser) return;
    const src = p || fallbackUser || {};
    const emailVal = src.email || fallbackUser?.email || "";
    const rawDob = src.dob ? String(src.dob).split("T")[0] : "";
    const genVal = src.gender ? String(src.gender).toUpperCase() : "";
    const phoneStr = formatPhone(
      src.countryCode || fallbackUser?.countryCode,
      src.mobile || src.phoneNumber || fallbackUser?.mobile
    );

    setForm({
      fullName: src.fullName || src.name || "",
      email: emailVal,
      dob: rawDob,
      gender: genVal,
      phoneDisplay: phoneStr,
    });
  };

  useEffect(() => {
    let active = true;
    const localUser = authService.getUser();
    const cached = localUser?.userProfile || localUser?.merchantProfile || localUser || null;
    if (cached) {
      applyProfileData(cached, localUser);
    }

    authService
      .getMerchantProfile()
      .then((res) => {
        if (!active) return;
        if (res?.status && res?.data) {
          applyProfileData(res.data, localUser);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch vendor profile:", err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });
    setSaving(true);
    try {
      const fd = new FormData();
      if (form.fullName.trim()) fd.append("fullName", form.fullName.trim());
      if (form.dob.trim()) fd.append("dob", form.dob.trim());
      if (form.gender) fd.append("gender", form.gender);

      const res = await authService.updateProfile(fd);
      if (res?.status) {
        setStatusMsg({ type: "success", text: res.message || "Profile updated successfully!" });
        if (res.data) {
          applyProfileData(res.data, authService.getUser());
        }
      } else {
        setStatusMsg({ type: "danger", text: res?.message || "Failed to update profile." });
      }
    } catch (err) {
      setStatusMsg({ type: "danger", text: err?.message || "Failed to update profile." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = () => {
    Swal.fire({
      title: "Are you sure?",
      text: "Do you want to permanently delete your merchant account? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await authService.deleteUser();
          if (res?.status) {
            await Swal.fire({
              title: "Deleted!",
              text: "Your account has been deleted.",
              icon: "success",
              confirmButtonColor: "#3e56f0",
            });
            router.replace("/login");
          } else {
            Swal.fire("Error!", res?.message || "Failed to delete account.", "error");
          }
        } catch (err) {
          Swal.fire("Error!", err?.message || "Failed to delete account.", "error");
        }
      }
    });
  };

  return (
    <>
      <Header />
      <div className="wrapper">
        <div className="hero-banner pb-5 pt-5">
          <div className="container">
            <div className="row justify-content-center">
              <div className="col-xl-8 col-lg-8 col-md-10">
                <div className="hero-banner-content">
                  <h2>Vendor Profile</h2>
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
                  <div className="content-card">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                      <h5 className="fw-bold m-0" style={{ color: "#171925" }}>
                        Profile details
                      </h5>
                    </div>

                    {statusMsg.text && (
                      <div className={`alert alert-${statusMsg.type} rounded-3 mb-4`} role="alert">
                        {statusMsg.text}
                      </div>
                    )}

                    {loading && !form.email && !form.fullName ? (
                      <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status" />
                        <p className="text-muted small mt-2 mb-0">Loading profile...</p>
                      </div>
                    ) : (
                      <form onSubmit={handleSave}>
                        <div className="row g-3">
                          <div className="col-12">
                            <label className="form-label fw-semibold small text-muted">
                              Vendor Name
                            </label>
                            <input
                              type="text"
                              className="form-control h_50"
                              value={form.fullName}
                              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                              placeholder="Enter vendor name"
                              required
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small text-muted">
                              Email Address
                            </label>
                            <input
                              type="email"
                              className="form-control h_50"
                              value={form.email}
                              readOnly
                              style={{ backgroundColor: "#f8fafc", color: "#475569" }}
                              placeholder="vendor@example.com"
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small text-muted">Date</label>
                            <input
                              type="text"
                              className="form-control h_50"
                              value={form.dob}
                              onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                              placeholder="DD-MM-YYYY"
                            />
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small text-muted">
                              Gender
                            </label>
                            <select
                              className="form-control h_50"
                              value={form.gender}
                              onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
                            >
                              <option value="">Select Gender</option>
                              <option value="FEMALE">FEMALE</option>
                              <option value="MALE">MALE</option>
                              <option value="OTHER">OTHER</option>
                            </select>
                          </div>

                          <div className="col-md-6">
                            <label className="form-label fw-semibold small text-muted">
                              Phone Number
                            </label>
                            <input
                              type="text"
                              className="form-control h_50"
                              value={form.phoneDisplay}
                              readOnly
                              style={{ backgroundColor: "#f8fafc", color: "#475569" }}
                              placeholder="+966 5XXXXXXXX"
                            />
                          </div>
                        </div>

                        <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center justify-content-sm-between gap-2 mt-4 pt-3 border-top">
                          <button
                            type="submit"
                            className="btn btn-primary px-4 fw-semibold"
                            disabled={saving}
                            style={{ height: "44px", borderRadius: "10px" }}
                          >
                            {saving ? "Saving..." : "Save Changes"}
                          </button>
                          <button
                            type="button"
                            onClick={handleDeleteAccount}
                            className="btn btn-outline-danger px-3 fw-semibold d-inline-flex align-items-center justify-content-center"
                            style={{ height: "44px", borderRadius: "10px" }}
                          >
                            <i className="fa-regular fa-trash-can me-2"></i>
                            Delete Account
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
