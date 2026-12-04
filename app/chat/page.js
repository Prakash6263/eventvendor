"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/Footer";
import VendorSidebar from "../components/VendorSidebar";
import { authService } from "../services/authService";
import { getEntityId } from "../utils/formatters";
import { resolveCustomer, resolveItemEvent } from "../utils/reservationHelpers";

function VendorChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventId = searchParams.get("eventId") || "";
  const userId = searchParams.get("userId") || "";
  const queryUserName = searchParams.get("userName") || searchParams.get("name") || "";

  const [customerName, setCustomerName] = useState(queryUserName || "Customer");
  const [customerAvatar, setCustomerAvatar] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [loadingChat, setLoadingChat] = useState(Boolean(eventId && userId));
  const [chatError, setChatError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(false);

  const chatBodyRef = useRef(null);

  useEffect(() => {
    if (queryUserName) {
      setCustomerName(queryUserName);
    }
  }, [queryUserName]);

  // Load recent customer reservations/bookings when no eventId/userId in URL (or for sidebar switcher)
  useEffect(() => {
    let active = true;
    async function loadThreads() {
      if (eventId && userId) return;
      setLoadingThreads(true);
      try {
        const [bookingRes, resRes, allEvRes, onlyEvRes] = await Promise.all([
          authService.getMerchantBookingRequests().catch(() => null),
          authService.getMerchantEvents().catch(() => null),
          authService.getMerchantAllEvents().catch(() => null),
          authService.getMerchantOnlyEvents().catch(() => null),
        ]);
        const allEvMap = new Map();
        [
          ...(Array.isArray(allEvRes?.data) ? allEvRes.data : []),
          ...(Array.isArray(onlyEvRes?.data) ? onlyEvRes.data : []),
        ].forEach((e) => {
          if (e && (e._id || e.id)) allEvMap.set(String(e._id || e.id), e);
        });
        const allEvents = Array.from(allEvMap.values());

        const combined = [
          ...(Array.isArray(bookingRes?.data) ? bookingRes.data : []),
          ...(Array.isArray(resRes?.data) ? resRes.data : []),
        ];

        const uniqueMap = new Map();
        combined.forEach((item) => {
          const ev = resolveItemEvent(item, allEvents);
          const org = resolveCustomer(item, ev);
          const evId = getEntityId(item.eventId) || getEntityId(ev._id) || getEntityId(ev);
          const uId =
            getEntityId(org._id) ||
            getEntityId(org.id) ||
            getEntityId(item.userId) ||
            getEntityId(ev.userId);
          if (!evId || !uId) return;
          const key = `${evId}:${uId}`;
          if (!uniqueMap.has(key)) {
            uniqueMap.set(key, {
              key,
              eventId: evId,
              userId: uId,
              eventTitle: ev.eventTitle || item.eventTitle || item.title || "Event",
              userName: org.fullName || org.name || "Customer",
              profilePic:
                org.profilePic && org.profilePic.startsWith("http") && !org.profilePic.includes("depositphotos")
                  ? org.profilePic
                  : "",
            });
          }
        });
        if (active) {
          setThreads(Array.from(uniqueMap.values()));
        }
      } catch (err) {
        console.error("Failed to load chat threads:", err);
      } finally {
        if (active) setLoadingThreads(false);
      }
    }
    loadThreads();
    return () => {
      active = false;
    };
  }, [eventId, userId]);

  // Load & poll active conversation
  useEffect(() => {
    if (!eventId || !userId) {
      setLoadingChat(false);
      return;
    }

    let active = true;
    let firstLoad = true;

    async function fetchConversation() {
      if (firstLoad) {
        setLoadingChat(true);
        setChatError("");
      }
      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Request timed out while loading conversation.")), 12000)
        );
        const res = await Promise.race([
          authService.getMerchantChat({ eventId, userId }),
          timeoutPromise,
        ]);

        if (!active) return;

        if (!res || !res.status || !res.data) {
          throw new Error(res?.message || "Failed to load conversation.");
        }

        const cId = res.data?._id || res.data?.chatId || res.data?.chat?._id || null;
        if (cId) setChatId(cId);

        const u = res.data?.participants?.user || res.data?.participants?.customer || res.data?.user || {};
        const resolvedName =
          u.fullName ||
          u.name ||
          (u.firstName ? `${u.firstName} ${u.lastName || ""}`.trim() : "") ||
          u.userName ||
          queryUserName ||
          "Customer";
        setCustomerName(resolvedName);
        if (u.profilePic && typeof u.profilePic === "string" && u.profilePic.startsWith("http")) {
          setCustomerAvatar(u.profilePic);
        }

        const msgs = Array.isArray(res.data?.messages)
          ? res.data.messages
          : Array.isArray(res.messages)
          ? res.messages
          : [];
        setMessages(msgs);
        setChatError("");
      } catch (err) {
        if (active && firstLoad) {
          setChatError(err?.message || "Could not load messages.");
        }
      } finally {
        if (active && firstLoad) {
          setLoadingChat(false);
          firstLoad = false;
        }
      }
    }

    fetchConversation();
    const timer = setInterval(fetchConversation, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [eventId, userId, queryUserName]);

  useEffect(() => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTop = chatBodyRef.current.scrollHeight;
    }
  }, [messages.length]);

  const avatarSrc = useMemo(() => {
    if (customerAvatar) return customerAvatar;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(customerName || "Customer")}&background=eef2ff&color=3e56f0&size=88`;
  }, [customerAvatar, customerName]);

  const handleSend = async (e) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || !eventId || !userId || sending) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic = {
      _id: tempId,
      content,
      createdAt: new Date().toISOString(),
      senderRole: "merchant",
      senderType: "merchant",
    };

    setDraft("");
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);

    try {
      const res = await authService.sendMerchantMessage({
        chatId,
        eventId,
        userId,
        content,
      });
      if (!res || !res.status) {
        throw new Error(res?.message || "Failed to send message.");
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      setDraft(content);
      setChatError(err?.message || "Failed to deliver message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Header />
      <div className="user-profile-wrapper" style={{ background: "#f7f8fc", minHeight: "calc(100vh - 80px)" }}>
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-3">
              <VendorSidebar />
            </div>

            <div className="col-lg-9">
              <div
                className="bg-white rounded-4 border shadow-sm overflow-hidden d-flex flex-column"
                style={{ borderColor: "#e9eaf0", height: "min(620px, calc(100vh - 165px))", minHeight: "420px" }}
              >
                {/* Chat Header */}
                <div className="px-3 px-sm-4 py-3 border-bottom bg-white d-flex align-items-center justify-content-between gap-2">
                  <div className="d-flex align-items-center gap-2 gap-sm-3 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => router.push("/reservation-list")}
                      className="btn btn-sm btn-light border rounded-pill px-3 py-1.5 fw-semibold d-inline-flex align-items-center gap-2 text-secondary flex-shrink-0"
                      style={{ fontSize: "13px" }}
                    >
                      <i className="fa-solid fa-arrow-left"></i>
                      <span>Back</span>
                    </button>

                    {eventId && userId ? (
                      <>
                        <div className="position-relative flex-shrink-0" style={{ width: "44px", height: "44px" }}>
                          <img
                            src={avatarSrc}
                            alt={customerName}
                            className="rounded-circle border"
                            style={{ width: "44px", height: "44px", objectFit: "cover" }}
                            onError={(e) => {
                              e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(customerName || "C")}&background=eef2ff&color=3e56f0&size=88`;
                            }}
                          />
                          <span
                            style={{
                              position: "absolute",
                              bottom: 0,
                              right: 0,
                              width: "10px",
                              height: "10px",
                              background: "#10b981",
                              border: "2px solid #ffffff",
                              borderRadius: "50%",
                            }}
                          ></span>
                        </div>
                        <div className="overflow-hidden">
                          <h6 className="fw-bold mb-0 text-dark text-truncate" style={{ fontSize: "15.5px" }}>
                            {customerName}
                          </h6>
                          <small className="text-success fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: "12px" }}>
                            <i className="bi bi-circle-fill" style={{ fontSize: "7px" }}></i>
                            Online • Customer
                          </small>
                        </div>
                      </>
                    ) : (
                      <div>
                        <h6 className="fw-bold mb-0 text-dark" style={{ fontSize: "15.5px" }}>Customer Messages</h6>
                        <small className="text-muted" style={{ fontSize: "12px" }}>Select a reservation customer to start chatting</small>
                      </div>
                    )}
                  </div>
                </div>

                {/* Chat Body */}
                <div
                  ref={chatBodyRef}
                  className="flex-grow-1 p-4 overflow-y-auto d-flex flex-column gap-3"
                  style={{ background: "#f8fafc" }}
                >
                  {!eventId || !userId ? (
                    loadingThreads ? (
                      <div className="text-center text-muted my-auto py-5">
                        <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
                        <p className="small text-muted mb-0">Loading your customer conversations...</p>
                      </div>
                    ) : threads.length === 0 ? (
                      <div className="text-center text-muted my-auto py-5">
                        <div
                          className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
                          style={{ width: "52px", height: "52px", borderRadius: "50%", background: "#f0efff", color: "#3e56f0" }}
                        >
                          <i className="bi bi-chat-dots fs-3"></i>
                        </div>
                        <h6 className="fw-bold mb-1 text-dark">No Customer Conversations Yet</h6>
                        <p className="small text-muted mb-3">Open a booking from Reservation List and click Chat to message the organizer.</p>
                        <button
                          type="button"
                          onClick={() => router.push("/reservation-list")}
                          className="btn btn-sm btn-primary rounded-pill px-4 py-2 fw-semibold"
                          style={{ background: "#3e56f0", border: "none" }}
                        >
                          View Reservations
                        </button>
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {threads.map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() =>
                              router.push(
                                `/chat?eventId=${encodeURIComponent(t.eventId)}&userId=${encodeURIComponent(t.userId)}&userName=${encodeURIComponent(t.userName)}`
                              )
                            }
                            className="btn text-start bg-white border rounded-3 p-3 d-flex align-items-center justify-content-between shadow-xs"
                            style={{ borderColor: "#e9eaf0" }}
                          >
                            <div className="d-flex align-items-center gap-3 overflow-hidden">
                              <img
                                src={
                                  t.profilePic ||
                                  `https://ui-avatars.com/api/?name=${encodeURIComponent(t.userName)}&background=eef2ff&color=3e56f0&size=88`
                                }
                                alt={t.userName}
                                className="rounded-circle border flex-shrink-0"
                                style={{ width: "44px", height: "44px", objectFit: "cover" }}
                              />
                              <div className="overflow-hidden">
                                <div className="fw-bold text-dark text-truncate" style={{ fontSize: "14.5px" }}>{t.userName}</div>
                                <div className="text-muted small text-truncate">{t.eventTitle}</div>
                              </div>
                            </div>
                            <span className="badge rounded-pill px-3 py-1.5 fw-semibold" style={{ background: "#f0efff", color: "#3e56f0" }}>
                              Open Chat <i className="fa-solid fa-arrow-right ms-1"></i>
                            </span>
                          </button>
                        ))}
                      </div>
                    )
                  ) : loadingChat ? (
                    <div className="text-center text-muted my-auto py-5">
                      <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
                      <p className="small text-muted mb-0">Loading conversation...</p>
                    </div>
                  ) : chatError ? (
                    <div className="text-center text-danger my-auto py-4 small">{chatError}</div>
                  ) : messages.length === 0 ? (
                    <div className="text-center text-muted my-auto py-5">
                      <div
                        className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
                        style={{ width: "52px", height: "52px", borderRadius: "50%", background: "#f0efff", color: "#3e56f0" }}
                      >
                        <i className="bi bi-chat-dots fs-3"></i>
                      </div>
                      <h6 className="fw-bold mb-1 text-dark">No messages yet</h6>
                      <p className="small text-muted mb-0">Start a conversation with {customerName} regarding their reservation.</p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const isOutgoing = msg.senderRole === "merchant" || msg.senderType === "merchant";
                      const timeLabel =
                        msg.timeAgo ||
                        (msg.createdAt
                          ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                          : "");
                      return (
                        <div
                          key={msg._id || idx}
                          className={`d-flex flex-column ${isOutgoing ? "align-self-end align-items-end" : "align-self-start align-items-start"}`}
                          style={{ maxWidth: "68%" }}
                        >
                          <div
                            className="px-3 py-2 rounded-4"
                            style={{
                              fontSize: "14.5px",
                              lineHeight: 1.45,
                              background: isOutgoing ? "#3e56f0" : "#ffffff",
                              color: isOutgoing ? "#ffffff" : "#171925",
                              border: isOutgoing ? "none" : "1px solid #e9eaf0",
                              borderBottomRightRadius: isOutgoing ? "4px" : "16px",
                              borderBottomLeftRadius: isOutgoing ? "16px" : "4px",
                            }}
                          >
                            {msg.content}
                          </div>
                          <span className="text-muted mt-1" style={{ fontSize: "11px" }}>
                            {timeLabel}
                            {isOutgoing && <i className="bi bi-check2-all ms-1"></i>}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Chat Input Footer */}
                <div className="px-4 py-3 bg-white border-top">
                  <form onSubmit={handleSend} className="d-flex align-items-center gap-2">
                    <input
                      type="text"
                      className="form-control rounded-pill px-4 py-2"
                      style={{ borderColor: "#e2e8f0", background: "#f8fafc", fontSize: "14px" }}
                      placeholder={eventId && userId ? `Message ${customerName}...` : "Select a customer above to chat..."}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={!eventId || !userId || sending}
                    />
                    <button
                      type="submit"
                      disabled={!eventId || !userId || !draft.trim() || sending}
                      className="btn rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: "42px", height: "42px", background: "#3e56f0", color: "#ffffff", border: "none" }}
                    >
                      <i className="fa-solid fa-paper-plane" style={{ fontSize: "14px" }}></i>
                    </button>
                  </form>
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

export default function Page() {
  return (
    <Suspense fallback={<div className="min-vh-100 bg-light" />}>
      <VendorChatContent />
    </Suspense>
  );
}
