"use client";

import { useState, useRef, useEffect } from "react";
import { countryCodes } from "../utils/countryCodes";

export default function CountryCodePicker({ value, onChange, className, style }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef(null);

  const selected = countryCodes.find((c) => c.code === value) || countryCodes[0];

  const q = searchQuery.trim().toLowerCase();
  const filteredCountries = countryCodes.filter(
    (c) =>
      !q ||
      c.country.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.iso && c.iso.toLowerCase().includes(q))
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="position-relative" ref={dropdownRef} dir="ltr" style={{ flexShrink: 0 }}>
      <button
        type="button"
        aria-label="Select country code"
        aria-expanded={isOpen}
        className={className || ""}
        onClick={() => setIsOpen((prev) => !prev)}
        style={
          style || {
            border: "none",
            borderRight: "1px solid #e2e8f0",
            background: "transparent",
            fontWeight: 700,
            color: "#171925",
            fontSize: "14px",
            cursor: "pointer",
            padding: "6px 10px 6px 2px",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            whiteSpace: "nowrap",
            direction: "ltr",
          }
        }
      >
        <span>{selected.code}</span>
        <i
          className={`fa-solid fa-chevron-${isOpen ? "up" : "down"}`}
          style={{ fontSize: "10px", color: "#64748b" }}
        />
      </button>

      {isOpen && (
        <div
          className="position-absolute start-0 top-100 mt-2 bg-white"
          style={{
            zIndex: 1050,
            width: "285px",
            borderRadius: "14px",
            border: "1px solid #e9eaf0",
            boxShadow: "0 14px 32px rgba(23, 25, 37, 0.14)",
            padding: "10px",
          }}
        >
          {/* Search Input */}
          <div
            className="mb-2 d-flex align-items-center gap-2"
            style={{
              backgroundColor: "#f7f8fc",
              borderRadius: "10px",
              border: "1px solid #e9eaf0",
              padding: "0 10px",
              height: "38px",
            }}
          >
            <i
              className="fa-solid fa-magnifying-glass"
              style={{ fontSize: "12px", color: "#94a3b8", flexShrink: 0 }}
            />
            <input
              type="text"
              placeholder="Search country or code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              style={{
                flex: 1,
                minWidth: 0,
                border: "none",
                outline: "none",
                background: "transparent",
                fontSize: "13px",
                color: "#171925",
                padding: 0,
              }}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#94a3b8",
                  fontSize: "12px",
                  cursor: "pointer",
                  padding: "2px 4px",
                  flexShrink: 0,
                }}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            )}
          </div>

          {/* Country List */}
          <div
            style={{
              maxHeight: "235px",
              overflowY: "auto",
              paddingRight: "2px",
            }}
          >
            {filteredCountries.length > 0 ? (
              filteredCountries.map((item, idx) => {
                const isSelected = item.code === value && item.iso === selected.iso;
                return (
                  <button
                    key={`${item.code}-${item.iso || idx}`}
                    type="button"
                    className="w-100 d-flex align-items-center justify-content-between border-0 text-start"
                    style={{
                      padding: "8px 10px",
                      borderRadius: "9px",
                      marginBottom: "2px",
                      backgroundColor: isSelected ? "#f0efff" : "transparent",
                      color: isSelected ? "#3e56f0" : "#171925",
                      fontWeight: isSelected ? 600 : 500,
                      fontSize: "13px",
                      cursor: "pointer",
                      transition: "background-color 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = "#f7f8fc";
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = "transparent";
                    }}
                    onClick={() => {
                      onChange(item.code);
                      setIsOpen(false);
                      setSearchQuery("");
                    }}
                  >
                    <span className="d-flex align-items-center gap-2 text-truncate" style={{ minWidth: 0 }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          color: isSelected ? "#3e56f0" : "#64748b",
                          minWidth: "22px",
                        }}
                      >
                        {item.iso}
                      </span>
                      <span className="text-truncate">{item.country}</span>
                    </span>
                    <span
                      className="ms-2"
                      style={{
                        backgroundColor: isSelected ? "#3e56f0" : "#f1f5f9",
                        color: isSelected ? "#ffffff" : "#475569",
                        fontSize: "11.5px",
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: "999px",
                        flexShrink: 0,
                      }}
                    >
                      {item.code}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="text-center py-3 text-muted" style={{ fontSize: "12.5px" }}>
                No country found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

