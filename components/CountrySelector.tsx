"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COUNTRIES,
  countryCodeToFlag,
  type Country,
  normalizeCountryName,
} from "@/lib/countries";

type Props = {
  value: string; // ISO 3166-1 alpha-2 code ("" when none selected)
  onChange: (code: string) => void;
  disabled?: boolean;
  label?: string;
};

const MAX_HEIGHT = 300;
const DROPDOWN_Z_INDEX = 60;

function normalize(value: string): string {
  return normalizeCountryName(value);
}

export default function CountrySelector({
  value,
  onChange,
  disabled = false,
  label = "Country",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    placement: "below" | "above";
  } | null>(null);
  const highlightedIndex = useRef(-1);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected: Country | undefined = useMemo(
    () => (value ? COUNTRIES.find((c) => c.code === value) : undefined),
    [value],
  );

  const term = normalize(query);
  const filtered = useMemo(() => {
    if (!term) return COUNTRIES;
    return COUNTRIES.filter((c) => normalize(c.name).includes(term));
  }, [term]);

  const isSelected = (code: string) => code === value;

  const placeDropdown = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || !open) return;
    const rect = trigger.getBoundingClientRect();
    let top = rect.bottom;
    let placement: "below" | "above" = "below";
    if (top + MAX_HEIGHT > window.innerHeight && rect.top > MAX_HEIGHT) {
      top = rect.top - MAX_HEIGHT;
      placement = "above";
    }
    setPosition({ top, left: rect.left, width: rect.width, placement });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    placeDropdown();
    const dialog = document.querySelector("dialog[open]");
    const handler = () => placeDropdown();
    window.addEventListener("scroll", placeDropdown, true);
    window.addEventListener("resize", placeDropdown);
    dialog?.addEventListener("scroll", handler);
    return () => {
      window.removeEventListener("scroll", placeDropdown, true);
      window.removeEventListener("resize", placeDropdown);
      dialog?.removeEventListener("scroll", handler);
    };
  }, [open, placeDropdown]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    highlightedIndex.current = -1;
  }, []);

  const handleMousedown = useCallback(
    (event: MouseEvent) => {
      const trigger = triggerRef.current;
      const list = listRef.current;
      if (
        trigger &&
        list &&
        !trigger.contains(event.target as Node) &&
        !list.contains(event.target as Node)
      ) {
        close();
      }
    },
    [close],
  );

  useEffect(() => {
    if (open) {
      document.addEventListener("mousedown", handleMousedown, true);
    }
    return () =>
      document.removeEventListener("mousedown", handleMousedown, true);
  }, [open, handleMousedown]);

  const scrollHighlightedIntoView = useCallback(() => {
    const list = listRef.current;
    const index = highlightedIndex.current;
    if (!list || index < 0) return;
    const node = list.children[index] as HTMLElement | undefined;
    if (!node) return;
    const listTop = list.scrollTop;
    const listBottom = listTop + list.clientHeight;
    const nodeTop = node.offsetTop - list.offsetTop;
    const nodeBottom = nodeTop + node.offsetHeight;
    if (nodeTop < listTop) list.scrollTop = nodeTop;
    else if (nodeBottom > listBottom)
      list.scrollTop = nodeBottom - list.clientHeight;
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        highlightedIndex.current = Math.min(
          highlightedIndex.current + 1,
          filtered.length - 1,
        );
        scrollHighlightedIntoView();
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        highlightedIndex.current = Math.max(highlightedIndex.current - 1, -1);
        scrollHighlightedIntoView();
        return;
      }
      if (event.key === "Home") {
        event.preventDefault();
        highlightedIndex.current = 0;
        scrollHighlightedIntoView();
        return;
      }
      if (event.key === "End") {
        event.preventDefault();
        highlightedIndex.current = filtered.length - 1;
        scrollHighlightedIntoView();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        const active = filtered[highlightedIndex.current];
        if (active) {
          onChange(active.code);
          close();
        }
        return;
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
        const key = event.key.toLowerCase();
        const start = (highlightedIndex.current + 1) % filtered.length;
        let index = start;
        let found = -1;
        do {
          if (
            filtered[index].name.toLowerCase().startsWith(key) ||
            normalize(filtered[index].name).startsWith(normalize(key))
          ) {
            found = index;
            break;
          }
          index = (index + 1) % filtered.length;
        } while (index !== start);
        if (found !== -1) {
          highlightedIndex.current = found;
          scrollHighlightedIntoView();
        }
      }
    },
    [open, filtered, onChange, close],
  );

  const selectCountry = useCallback(
    (country: Country) => {
      onChange(country.code);
      setQuery("");
      close();
    },
    [onChange, close],
  );

  const selectedDisplay = selected
    ? `${countryCodeToFlag(selected.code)} ${selected.name}`
    : "";

  return (
    <div className="country-selector" onKeyDown={handleKeyDown}>
      <label className="country-label" htmlFor="profile-country">
        {label}
      </label>
      <div className="country-trigger-wrap" style={{ position: "relative" }}>
        <button
          ref={triggerRef}
          id="profile-country"
          className={`country-trigger${disabled ? " country-trigger--disabled" : ""}`}
          type="button"
          aria-label={selected ? `Selected country: ${selected.name}` : "Select a country"}
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            setOpen(!open);
            if (!open) setQuery("");
          }}
        >
          <span className="country-trigger-display">
            {selected ? (
              <>
                <span className="country-flag" aria-hidden="true">
                  {countryCodeToFlag(selected.code)}
                </span>
                <span className="country-name">{selected.name}</span>
              </>
            ) : (
              <span className="country-placeholder">Select a country</span>
            )}
          </span>
          <span className="country-chevron" aria-hidden="true">
            ▾
          </span>
        </button>
      </div>
      <div
        className="country-dropdown"
        role="listbox"
        aria-label={label}
        data-open={open}
        style={
          position && open
            ? {
                position: "fixed",
                zIndex: DROPDOWN_Z_INDEX,
                top: position.top,
                left: position.left,
                width: position.width,
                maxHeight: MAX_HEIGHT,
                visibility: "visible",
                opacity: 1,
                transform: "scale(1)",
                pointerEvents: "auto",
              }
            : {
                position: "fixed",
                zIndex: DROPDOWN_Z_INDEX,
                top: 0,
                left: 0,
                width: 0,
                visibility: "hidden",
                opacity: 0,
                transform: "scale(0.96)",
                pointerEvents: "none",
              }
        }
      >
        <div className="country-dropdown-search-wrap">
          <input
            ref={searchRef}
            className="country-dropdown-search"
            type="search"
            inputMode="search"
            autoComplete="off"
            autoFocus
            placeholder="Search countries…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                close();
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="country-dropdown-clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                highlightedIndex.current = -1;
                searchRef.current?.focus();
              }}
            >
              ×
            </button>
          )}
        </div>
        {filtered.length === 0 ? (
          <div className="country-dropdown-empty" role="status">
            No countries match “{query}”.
          </div>
        ) : (
          <ul ref={listRef} role="listbox" aria-label={label}>
            {filtered.map((country, index) => {
              const active = highlightedIndex.current === index;
              return (
                <li
                  key={country.code}
                  role="option"
                  aria-selected={isSelected(country.code) || active}
                  id={`country-option-${country.code}`}
                  className={`country-option${
                    isSelected(country.code)
                      ? " country-option--selected"
                      : ""
                  }${active ? " country-option--active" : ""}`}
                  onClick={() => selectCountry(country)}
                  onMouseEnter={() => {
                    highlightedIndex.current = index;
                  }}
                >
                  <span className="country-option-flag" aria-hidden="true">
                    {countryCodeToFlag(country.code)}
                  </span>
                  <span className="country-option-name">{country.name}</span>
                  {isSelected(country.code) && (
                    <span className="country-option-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
