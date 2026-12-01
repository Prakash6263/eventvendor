"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { authService } from "../services/authService";
import CountryCodePicker from "../components/CountryCodePicker";
import { useLanguage } from "../context/LanguageContext";

export default function SignupPage() {
  const router = useRouter();
  const { isArabic } = useLanguage();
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

  const copy = isArabic
    ? {
        title: "إنشاء حساب",
        subtitle: "أنشئ حساب عملك لإدارة الفعاليات والحجوزات.",
        fullNameLabel: "الاسم الكامل*",
        fullNamePlaceholder: "أدخل اسمك الكامل",
        emailLabel: "البريد الإلكتروني*",
        emailPlaceholder: "أدخل بريد العمل الإلكتروني",
        phoneLabel: "رقم الهاتف*",
        phonePlaceholder: "أدخل رقم الهاتف",
        passwordLabel: "كلمة المرور*",
        passwordPlaceholder: "6 أحرف على الأقل",
        confirmPasswordLabel: "تأكيد كلمة المرور*",
        confirmPasswordPlaceholder: "أعد إدخال كلمة المرور",
        submit: "إنشاء حساب",
        submitting: "جاري إنشاء الحساب...",
        alreadyHave: "لديك حساب بالفعل؟",
        signIn: "تسجيل الدخول",
        errFullName: "يرجى إدخال الاسم الكامل.",
        errEmail: "يرجى إدخال البريد الإلكتروني.",
        errMobile: "يرجى إدخال رقم الهاتف.",
        errPassLen: "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.",
        errPassMatch: "كلمتا المرور غير متطابقتين.",
        errFail: "فشل التسجيل. يرجى المحاولة مرة أخرى.",
        errUnable: "تعذر إنشاء الحساب. يرجى المحاولة مرة أخرى.",
        otpSent: "تم إرسال رمز التحقق إلى هاتفك بنجاح.",
      }
    : {
        title: "Sign Up",
        subtitle: "Create your business account to manage events & reservations.",
        fullNameLabel: "Full Name*",
        fullNamePlaceholder: "Enter your full name",
        emailLabel: "Your Email*",
        emailPlaceholder: "Enter your business email",
        phoneLabel: "Phone Number*",
        phonePlaceholder: "Enter phone number",
        passwordLabel: "Password*",
        passwordPlaceholder: "Min 6 characters",
        confirmPasswordLabel: "Confirm Password*",
        confirmPasswordPlaceholder: "Re-enter password",
        submit: "Sign Up",
        submitting: "Creating Account...",
        alreadyHave: "Already have an account?",
        signIn: "Sign In",
        errFullName: "Please enter your full name.",
        errEmail: "Please enter your email address.",
        errMobile: "Please enter your phone number.",
        errPassLen: "Password must be at least 6 characters.",
        errPassMatch: "Passwords do not match.",
        errFail: "Registration failed. Please try again.",
        errUnable: "Unable to create the account. Please try again.",
        otpSent: "OTP sent to mobile successfully.",
      };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!form.fullName.trim()) {
      setErrorMsg(copy.errFullName);
      return;
    }

    if (!form.email.trim()) {
      setErrorMsg(copy.errEmail);
      return;
    }

    if (!form.mobile.trim()) {
      setErrorMsg(copy.errMobile);
      return;
    }

    if (form.password.length < 6) {
      setErrorMsg(copy.errPassLen);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setErrorMsg(copy.errPassMatch);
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
        setSuccessMsg(response.message || copy.otpSent);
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
        setErrorMsg(response?.message || copy.errFail);
      }
    } catch (err) {
      setErrorMsg(err?.message || copy.errUnable);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div
        className="form-wrapper d-flex flex-column min-vh-100"
        style={{ backgroundColor: "#F5F7F9" }}
      >
        <div
          className="app-form-content flex-grow-1 d-flex align-items-center justify-content-center px-3"
          style={{ paddingTop: "132px", paddingBottom: "64px" }}
        >
          <div
            className="registration border p-4 p-md-5 rounded-4 bg-white shadow-lg position-relative"
            style={{ maxWidth: "560px", width: "100%", borderColor: "#e9eaf0" }}
          >
            <form onSubmit={handleSignup} noValidate>
              <div className="text-center mb-4">
                <h2 className="fw-bold mb-1" style={{ color: "#171925", fontSize: "28px" }}>
                  {copy.title}
                </h2>
                <p className="mb-0" style={{ color: "#5d6270", fontSize: "14px" }}>
                  {copy.subtitle}
                </p>
              </div>

              {errorMsg && (
                <div
                  className="alert alert-danger py-2 fs-6 rounded-3 mb-3 d-flex align-items-center gap-2"
                  role="alert"
                >
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div
                  className="alert alert-success py-2 fs-6 rounded-3 mb-3 d-flex align-items-center gap-2"
                  role="alert"
                >
                  <i className="fa-solid fa-circle-check"></i>
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="row g-3">
                {/* Full Name */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">{copy.fullNameLabel}</label>
                    <input
                      className="form-control h_50"
                      type="text"
                      placeholder={copy.fullNamePlaceholder}
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">{copy.emailLabel}</label>
                    <input
                      className="form-control h_50"
                      type="email"
                      placeholder={copy.emailPlaceholder}
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Phone Number with Searchable Country Code (always LTR so +code stays intact) */}
                <div className="col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">{copy.phoneLabel}</label>
                    <div
                      dir="ltr"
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
                        placeholder={copy.phonePlaceholder}
                        value={form.mobile}
                        onChange={(e) =>
                          updateField("mobile", e.target.value.replace(/[^0-9]/g, ""))
                        }
                        style={{
                          outline: "none",
                          fontSize: "14px",
                          color: "#171925",
                          minWidth: 0,
                          textAlign: "left",
                        }}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Password */}
                <div className="col-md-6 col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">{copy.passwordLabel}</label>
                    <div
                      className="d-flex align-items-center bg-white"
                      style={{
                        height: "50px",
                        border: "1px solid #ced4da",
                        borderRadius: "6px",
                        padding: "0 12px",
                        gap: "8px",
                      }}
                    >
                      <input
                        className="border-0 bg-transparent flex-grow-1 h-100"
                        type={showPassword ? "text" : "password"}
                        placeholder={copy.passwordPlaceholder}
                        value={form.password}
                        onChange={(e) => updateField("password", e.target.value)}
                        style={{ outline: "none", fontSize: "14px", color: "#171925", minWidth: 0 }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label="Toggle password visibility"
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#64748b",
                          cursor: "pointer",
                          padding: "4px",
                          flexShrink: 0,
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        <i className={`fas ${showPassword ? "fa-eye" : "fa-eye-slash"}`}></i>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="col-md-6 col-12">
                  <div className="form-group">
                    <label className="form-label fw-semibold">{copy.confirmPasswordLabel}</label>
                    <div
                      className="d-flex align-items-center bg-white"
                      style={{
                        height: "50px",
                        border: "1px solid #ced4da",
                        borderRadius: "6px",
                        padding: "0 12px",
                        gap: "8px",
                      }}
                    >
                      <input
                        className="border-0 bg-transparent flex-grow-1 h-100"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder={copy.confirmPasswordPlaceholder}
                        value={form.confirmPassword}
                        onChange={(e) => updateField("confirmPassword", e.target.value)}
                        style={{ outline: "none", fontSize: "14px", color: "#171925", minWidth: 0 }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label="Toggle confirm password visibility"
                        style={{
                          border: "none",
                          background: "transparent",
                          color: "#64748b",
                          cursor: "pointer",
                          padding: "4px",
                          flexShrink: 0,
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        <i className={`fas ${showConfirmPassword ? "fa-eye" : "fa-eye-slash"}`}></i>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="col-12 mt-4">
                  <button
                    className="main-btn btn-hover w-100 border-0 d-flex align-items-center justify-content-center gap-2"
                    type="submit"
                    disabled={loading}
                    style={{ height: "50px", opacity: loading ? 0.7 : 1 }}
                  >
                    {loading ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin"></i>
                        <span>{copy.submitting}</span>
                      </>
                    ) : (
                      <>
                        <i className="fas fa-user-plus"></i>
                        <span>{copy.submit}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            <div className="text-center mt-4">
              <span style={{ color: "#5d6270", fontSize: "14px" }}>{copy.alreadyHave} </span>
              <Link
                href="/login"
                className="text-decoration-none fw-bold"
                style={{ color: "#3e56f0", fontSize: "14px" }}
              >
                {copy.signIn}
              </Link>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
