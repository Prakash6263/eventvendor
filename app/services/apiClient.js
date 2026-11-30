export const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://eventuna.com/api";

export const getLanguage = () => {
  if (typeof window !== "undefined") {
    const lang = localStorage.getItem("eventuna_lang");
    return lang === "ar" ? "ar" : "en";
  }
  return "en";
};

export const withLangQuery = (url, method = "GET") => {
  if (String(method).toUpperCase() !== "GET") return url;
  if (getLanguage() !== "ar") return url;
  if (/[?&](lang|language|locale)=/i.test(url)) return url;
  return url.includes("?") ? `${url}&lang=ar` : `${url}?lang=ar`;
};

export const getToken = () => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("merchant_token") || "";
  }
  return "";
};

export const getUser = () => {
  if (typeof window !== "undefined") {
    const userStr = localStorage.getItem("merchant_info");
    return userStr ? JSON.parse(userStr) : null;
  }
  return null;
};

export const clearUserScopedData = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("eventuna-latest-event");
    localStorage.removeItem("eventuna-latest-event-id");
    localStorage.removeItem("eventuna-contacts");
    localStorage.removeItem("eventuna-reservations");
    localStorage.removeItem("eventuna-latest-reservation");
    localStorage.removeItem("event-details-back-url");
    localStorage.removeItem("event-details-back-label");
    localStorage.removeItem("eventuna-merchant-onboarding-draft");
  }
};

export const saveAuthData = (authData) => {
  if (typeof window !== "undefined") {
    const currentUser = getUser() || {};
    const isAuthSessionUpdate = !!(authData.token || authData.userId || authData.email);

    if (isAuthSessionUpdate) {
      clearUserScopedData();
    }

    if (authData.token) {
      localStorage.setItem("merchant_token", authData.token);
    }
    const updatedUser = isAuthSessionUpdate ? { ...authData } : { ...currentUser, ...authData };
    localStorage.setItem("merchant_info", JSON.stringify(updatedUser));
  }
};

export const clearAuthData = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("merchant_token");
    localStorage.removeItem("merchant_info");
    localStorage.removeItem("eventuna-signup-service-id");
    localStorage.removeItem("eventuna-signup-service-name");
    clearUserScopedData();
  }
};

export const isLoggedIn = () => {
  if (typeof window !== "undefined") {
    return !!localStorage.getItem("merchant_token");
  }
  return false;
};

export const isAuthFailureResponse = (response, data) => {
  const message = String(data?.message || data?.error || "").toLowerCase();
  return response?.status === 401 ||
    response?.status === 403 ||
    message.includes("invalid token") ||
    message.includes("token expired") ||
    message.includes("jwt expired") ||
    message.includes("unauthorized");
};

export const handleAuthFailure = () => {
  if (typeof window === "undefined") return;

  clearAuthData();

  window.dispatchEvent(new Event("merchant-auth-expired"));
};

export const apiRequest = async (endpoint, options = {}) => {
  const requestWithRetry = async (requestUrl, config) => {
    try {
      return await fetch(requestUrl, config);
    } catch (error) {
      const method = String(config.method || "GET").toUpperCase();
      if (method !== "GET") throw error;

      // Profile/status checks run during page startup and can briefly overlap a
      // connection change or backend restart. Retrying GET once avoids turning
      // that transient failure into a broken page. Mutating requests are never
      // retried because doing so could create duplicate data.
      await new Promise((resolve) => globalThis.setTimeout(resolve, 400));
      return await fetch(requestUrl, config);
    }
  };

  try {
    const isFormData = options.body instanceof FormData;
    const defaultHeaders = {};

    if (!isFormData) {
      defaultHeaders["Content-Type"] = "application/json";
    }

    const token = getToken();
    if (token) {
      defaultHeaders["Authorization"] = `Bearer ${token}`;
    }

    // Automatically stringify body if it's an object and not FormData
    let requestBody = options.body;
    if (requestBody && !isFormData && typeof requestBody === "object") {
      requestBody = JSON.stringify(requestBody);
    }

    const config = {
      ...options,
      body: requestBody,
      headers: {
        ...defaultHeaders,
        ...(options.headers || {}),
      },
    };

    const method = String(options.method || "GET").toUpperCase();
    const rawUrl = /^https?:\/\//i.test(endpoint) ? endpoint : `${BASE_URL}${endpoint}`;
    const requestUrl = withLangQuery(rawUrl, method);
    const response = await requestWithRetry(requestUrl, config);
    const data = await response.json();

    if (isAuthFailureResponse(response, data)) {
      handleAuthFailure();
      return {
        status: false,
        message: data?.message || "Session expired. Please login again.",
      };
    }

    return data;
  } catch (error) {
    // Next.js dev mode promotes console.error calls to its full-screen error
    // overlay. A handled network failure should remain a regular application
    // state, so report it without crashing or obscuring the current page.
    console.warn(`API request unavailable [${endpoint}]`, error?.message || error);
    return {
      status: false,
      message: "Unable to connect to Eventuna. Please check your connection and try again.",
    };
  }
};
