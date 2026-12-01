"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { authService } from "../services/authService";
import CountryCodePicker from "../components/CountryCodePicker";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    countryCode: "+966",
    mobile: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!form.fullName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    if (!form.email.trim()) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    if (!form.mobile.trim()) {
      setErrorMsg("Please enter your phone number.");
      return;
    }

    if (form.password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const cleanCountryCode = form.countryCode.startsWith("+")
        ? form.countryCode
        : `+${form.countryCode}`;
      const cleanDigits = form.mobile.trim().replace(/^0+/, "");
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: cleanDigits,
        countryCode: cleanCountryCode || "+966",
        password: form.password,
        ios_register_id: "IOS123",
      };

      const response = await authService.signup(payload);

      if (response?.status) {
        setSuccessMsg(response.message || "OTP sent to mobile successfully.");
        const userId =
          response.userId ||
          response.merchantId ||
          response.data?._id ||
          response.data?.userId ||
          "";

        const fullMobile = `${payload.countryCode} ${payload.mobile}`;
        if (userId) {
          localStorage.setItem("eventuna-signup-user-id", userId);
          localStorage.setItem("eventuna-signup-mobile", fullMobile);
        }

        setTimeout(() => {
          router.push(
            `/verification?userId=${encodeURIComponent(userId)}&mobile=${encodeURIComponent(fullMobile)}`
          );
        }, 600);
      } else {
        setErrorMsg(response?.message || "Registration failed. Please try again.");
      }
    } catch (err) {
      setErrorMsg(err?.message || "Unable to create the account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="form-wrapper d-flex flex-column min-vh-100" style={{ backgroundColor: "#F5F7F9" }}>
        <div
          className="app-form-content flex-grow-1 d-flex align-items-center justify-content-center px-3"
          style={{ paddingTop: "110px", paddingBottom: "60px" }}
        >
          <div
            className="registration border p-4 p-md-5 rounded-4 bg-white shadow-lg position-relative"
            style={{ maxWidth: "560px", width: "100%", borderColor: "#e9eaf0" }}
          >
            <form onSubmit={handleSignup} noValidate>
              <div className="text-center mb-4">
                <h2 className="fw-bold mb-1" style={{ color: "#171925", fontSize: "28px" }}>
                  Sign Up
                </h2>
                <p className="mb-0" style={{ color: "#5d6270", fontSize: "14px" }}>
                  Create your business account to manage events & reservations.
                </p>
              </div>

              {errorMsg && (
                <div className="alert alert-danger py-2 fs-6 rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="alert alert-success py-2 fs-6 rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
                  <i className="fa-solid fa-circle-check"></i>
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="row g-3">
                {/* Full Name */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">Full Name*</label>
                    <input
                      className="form-control h_50"
                      type="text"
                      placeholder="Enter your full name"
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">Your Email*</label>
                    <input
                      className="form-control h_50"
                      type="email"
                      placeholder="Enter your business email"
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Phone Number with Searchable Country Code */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">Phone Number*</label>
                    <div
                      className="d-flex align-items-center bg-white"
                      style={{
                        height: "50px",
                        border: "1px solid #ced4da",
                        borderRadius: "6px",
                        paddingLeft: "12px",
                        paddingRight: "12px",
                        gap: "8px",
                      }}
                    >
                      <CountryCodePicker
                        value={form.countryCode}
                        onChange={(code) => updateField("countryCode", code)}
                      />
                      <input
                        className="border-0 bg-transparent flex-grow-1 h-100"
                        type="tel"
                        inputMode="numeric"
                        placeholder="Enter phone number"
                        value={form.mobile}
                        onChange={(e) => updateField("mobile", e.target.value.replace(/[^0-9]/g, ""))}
                        style={{ outline: "none", fontSize: "14px", color: "#171925", minWidth: 0 }}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Password */}
                <div className="col-md-6 col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">Password*</label>
                    <div className="loc-group position-relative">
                      <input
                        className="form-control h_50 pe-5"
                        type={showPassword ? "text" : "password"}
                        placeholder="Min 6 characters"
                        value={form.password}
                        onChange={(e) => updateField("password", e.target.value)}
                        required
                      />
                      <span
                        className="pass-show-eye position-absolute top-50 translate-middle-y me-3 end-0"
                        onClick={() => setShowPassword((prev) => !prev)}
                        style={{ zIndex: 10, cursor: "pointer" }}
                      >
                        <i className={`fas ${showPassword ? "fa-eye" : "fa-eye-slash"} text-muted`}></i>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="col-md-6 col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">Confirm Password*</label>
                    <div className="loc-group position-relative">
                      <input
                        className="form-control h_50 pe-5"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter password"
                        value={form.confirmPassword}
                        onChange={(e) => updateField("confirmPassword", e.target.value)}
                        required
                      />
                      <span
                        className="pass-show-eye position-absolute top-50 translate-middle-y me-3 end-0"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        style={{ zIndex: 10, cursor: "pointer" }}
                      >
                        <i className={`fas ${showConfirmPassword ? "fa-eye" : "fa-eye-slash"} text-muted`}></i>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="col-12 mt-4">
                  <button
                    className="main-btn btn-hover w-100 border-0 d-flex align-items-center justify-content-center"
                    type="submit"
                    disabled={loading}
                    style={{ height: "50px", opacity: loading ? 0.7 : 1 }}
                  >
                    {loading ? (
                      <span>
                        <i className="fa-solid fa-spinner fa-spin me-2"></i> Creating Account...
                      </span>
                    ) : (
                      <span>
                        Sign Up <i className="fas fa-user-plus ms-2"></i>
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </form>

            <div className="text-center mt-4">
              <span style={{ color: "#5d6270", fontSize: "14px" }}>Already have an account? </span>
              <Link
                href="/login"
                className="text-decoration-none fw-bold"
                style={{ color: "#3e56f0", fontSize: "14px" }}
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
