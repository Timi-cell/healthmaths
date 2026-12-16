"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COUNTRIES, findCountryByCode, type Country } from "@/lib/countries";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

type Props = {
  id?: string;
  label: string;
  value: string; // ISO 3166-1 alpha-2 code
  onChange: (code: string, name: string) => void;
  disabled?: boolean;
  required?: boolean;
};

export default function CountryComboBox({
  id,
  label,
  value,
  onChange,
  disabled = false,
  required = false,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [dropUp, setDropUp] = useState(false);
  const didMount = useRef(false);

  const selectedFromProps = findCountryByCode(value);
  const selectedName = selectedCountry?.name ?? selectedFromProps?.name ?? "";

  // Resolve the displayed country when the value prop changes from outside.
  useEffect(() => {
    const country = findCountryByCode(value);
    if (country && (!selectedCountry || country.code !== selectedCountry.code)) {
      setSelectedCountry(country);
    }
  }, [value, selectedCountry?.code]);

  // Sync the visible input with the selected name when not interacting.
  useEffect(() => {
    if (!didMount.current || open || !inputRef.current) return;
    inputRef.current.value = selectedName;
    didMount.current = true;
  }, [selectedName, open, didMount]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const container = containerRef.current;
      if (container && !container.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (!open) return;
    const field = inputRef.current;
    const listbox = listboxRef.current;
    if (!field || !listbox) return;
    const rect = field.getBoundingClientRect();
    const listHeight = listbox.offsetHeight;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    if (spaceBelow < listHeight && spaceAbove > spaceBelow) {
      setDropUp(true);
    } else {
      setDropUp(false);
    }
  }, [open]);

  const filtered = COUNTRIES.filter((country) =>
    normalize(country.name).includes(normalize(query)),
  );

  const selectCountry = useCallback(
    (country: Country) => {
      setSelectedCountry(country);
      setQuery(country.name);
      setOpen(false);
      inputRef.current?.focus();
      onChange(country.code, country.name);
    },
    [onChange],
  );

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setQuery(next);
      if (!next) setSelectedCountry(null);
      setOpen(true);
      setHighlighted(0);
    },
    [],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case "ArrowDown": {
          event.preventDefault();
          setOpen(true);
          setHighlighted((prev) =>
            prev >= filtered.length - 1 ? prev : prev + 1,
          );
          return;
        }
        case "ArrowUp": {
          event.preventDefault();
          setOpen(true);
          setHighlighted((prev) => (prev <= 0 ? -1 : prev - 1));
          return;
        }
        case "Home": {
          event.preventDefault();
          setOpen(true);
          setHighlighted(0);
          return;
        }
        case "End": {
          event.preventDefault();
          setOpen(true);
          setHighlighted(filtered.length - 1);
          return;
        }
        case "Enter": {
          if (open) {
            event.preventDefault();
            const target =
              highlighted >= 0 && highlighted < filtered.length
                ? filtered[highlighted]
                : filtered[0];
            if (target) selectCountry(target);
          } else {
            setOpen(true);
            setHighlighted(0);
          }
          return;
        }
        case "Escape": {
          setOpen(false);
          return;
        }
        default:
          return;
      }
    },
    [open, filtered, highlighted, selectCountry],
  );

  const handleOptionMouseDown = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
    },
    []);
  const handleOptionClick = useCallback(
    (country: Country) => () => {
      selectCountry(country);
    },
    [selectCountry],
  );

  return (
    <div className="country-combobox" ref={containerRef}>
      <label
        className="country-label"
        htmlFor={id || "country-combobox-input"}
      >
        {label}
        {required && <span className="required" aria-hidden="true">*</span>}
      </label>
      <div className="country-field">
        <input
          ref={inputRef}
          id={id || "country-combobox-input"}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={open ? "country-listbox" : undefined}
          aria-expanded={open}
          aria-activedescendant={
            open && highlighted >= 0
              ? `country-option-${highlighted}`
              : undefined
          }
          aria-required={required}
          disabled={disabled}
          value={open || !selectedName ? query : selectedName}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          autoComplete="off"
          spellCheck={false}
        />
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            setOpen((current) => !current);
          }}
        >
          <span className="ui-icon">▾</span>
        </button>
      </div>
      {open && (
        <ul
          ref={listboxRef}
          id="country-listbox"
          role="listbox"
          aria-label={label}
          className={`country-listbox${dropUp ? " country-drop-up" : ""}`}
        >
          {filtered.length === 0 ? (
            <li
              role="option"
              aria-disabled="true"
              className="country-option country-option-empty"
            >
              No countries found
            </li>
          ) : (
            filtered.map((country, index) => {
              const active = highlighted === index;
              const chosen =
                selectedCountry?.code === country.code ||
                (!selectedCountry && query === "" && country.code === value);
              return (
                <li
                  key={country.code}
                  id={`country-option-${index}`}
                  role="option"
                  aria-selected={chosen || active ? undefined : false}
                  data-active={active ? true : undefined}
                  data-code={country.code}
                  className={`country-option${chosen ? " country-option-selected" : ""}${active ? " country-option-highlighted" : ""}`}
                  onMouseDown={handleOptionMouseDown}
                  onClick={handleOptionClick(country)}
                  onPointerMove={() => setHighlighted(index)}
                >
                  {country.name}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
