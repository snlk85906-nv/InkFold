import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, ChevronDown } from "lucide-react";
import { sanitizeMobileNumber } from "@/lib/utils";

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
  prefix: string;
}

const COUNTRY_OPTIONS: CountryOption[] = [
  { code: "IN", name: "India", flag: "🇮🇳", prefix: "+91" },
  { code: "AE", name: "UAE", flag: "🇦🇪", prefix: "+971" },
  { code: "US", name: "United States", flag: "🇺🇸", prefix: "+1" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", prefix: "+44" },
  { code: "SG", name: "Singapore", flag: "🇸🇬", prefix: "+65" },
];

export interface PhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  error?: string | null;
  placeholder?: string;
  onEnterPress?: () => void;
  id?: string;
}

export function PhoneInput({
  value,
  onChange,
  disabled = false,
  autoFocus = true,
  error = null,
  placeholder = "98765 43210",
  onEnterPress,
  id = "phone-input",
}: PhoneInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRY_OPTIONS[0]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current && !disabled) {
      inputRef.current.focus();
    }
  }, [autoFocus, disabled]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Format 10 digits as XXXXX XXXXX visually (never allowing leading 0)
  const cleanDigits = sanitizeMobileNumber(value);
  const formattedDisplay =
    cleanDigits.length > 5
      ? `${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`
      : cleanDigits;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = sanitizeMobileNumber(e.target.value);
    onChange(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onEnterPress) {
      e.preventDefault();
      onEnterPress();
    }
  };

  const isValid = cleanDigits.length === 10 && /^[6-9]/.test(cleanDigits);
  const hasStartedInvalid = cleanDigits.length > 0 && !/^[6-9]/.test(cleanDigits);

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
      >
        Mobile Number
      </label>

      <div className="relative flex items-center">
        {/* Country Code Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="flex h-11 sm:h-12 items-center gap-1 sm:gap-1.5 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
          >
            <span className="text-sm sm:text-base" role="img" aria-label={selectedCountry.name}>
              {selectedCountry.flag}
            </span>
            <span>{selectedCountry.prefix}</span>
            <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400" />
          </button>

          {isDropdownOpen && (
            <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-52 overflow-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl animate-in fade-in zoom-in-95 duration-150">
              {COUNTRY_OPTIONS.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(c);
                    setIsDropdownOpen(false);
                    inputRef.current?.focus();
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    selectedCountry.code === c.code
                      ? "bg-emerald-50 font-semibold text-emerald-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="text-sm">{c.flag}</span>
                    <span>{c.name}</span>
                  </span>
                  <span className="font-mono text-slate-400">{c.prefix}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Number Input */}
        <div className="relative flex-1">
          <input
            id={id}
            ref={inputRef}
            type="tel"
            inputMode="numeric"
            pattern="[0-9 ]*"
            maxLength={20} // Allow autofill/paste with +91 or leading 0 before sanitizing to 10 digits
            autoComplete="tel-national"
            disabled={disabled}
            value={formattedDisplay}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className={`h-11 sm:h-12 w-full rounded-r-xl border bg-white px-3 sm:px-4 text-sm sm:text-base font-semibold tracking-wide text-slate-900 transition-all placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 ${
              error || hasStartedInvalid
                ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                : isValid
                ? "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-100"
                : "border-slate-200 focus:border-emerald-500 focus:ring-emerald-100"
            }`}
          />

          {isValid && (
            <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-600 animate-in zoom-in-75">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          )}
        </div>
      </div>

      {/* Validation / Error hints */}
      {error ? (
        <div className="flex items-center gap-1.5 text-xs font-medium text-red-600 animate-in fade-in slide-in-from-top-1">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : hasStartedInvalid ? (
        <div className="flex items-center gap-1.5 text-xs font-medium text-amber-600 animate-in fade-in">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
          <span>Please enter a valid 10-digit Indian mobile number (starts with 6, 7, 8, or 9)</span>
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          We will send a 6-digit verification code to this mobile number via WhatsApp/SMS.
        </p>
      )}
    </div>
  );
}

export default PhoneInput;
