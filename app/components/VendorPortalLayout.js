"use client";

import Header from "./Header";
import VendorSidebar from "./VendorSidebar";
import Footer from "./Footer";

export default function VendorPortalLayout({ children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "#f8f9fc" }}>
      <Header />
      <div className="vendor-portal-body" style={{ display: "flex", flex: 1, overflow: "hidden", paddingTop: "96px" }}>
        {/* Fixed Sidebar — desktop only */}
        <aside
          className="vendor-portal-sidebar d-none d-lg-block"
          style={{
            width: "275px",
            flexShrink: 0,
            height: "calc(100vh - 96px)",
            overflowY: "auto",
            borderRight: "1px solid #e8ecf4",
            padding: "16px 12px 24px 12px",
            background: "#fff",
          }}
        >
          <VendorSidebar />
        </aside>
        {/* Main content — scrolls independently */}
        <main
          className="vendor-portal-main"
          style={{
            flex: 1,
            minWidth: 0,
            overflowY: "auto",
            padding: "24px 32px 60px 32px",
          }}
        >
          {children}
        </main>
      </div>
      <div className="d-lg-none">
        <Footer />
      </div>
    </div>
  );
}

