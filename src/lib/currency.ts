"use client";

import { useState, useEffect, useCallback } from "react";

export type CurrencyCode = "USD" | "BDT" | "EUR" | "GBP" | "INR" | "CAD" | "AUD";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromUsd: number;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: "USD", symbol: "$", name: "US Dollar", rateFromUsd: 1 },
  { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", rateFromUsd: 120 },
  { code: "EUR", symbol: "€", name: "Euro", rateFromUsd: 0.92 },
  { code: "GBP", symbol: "£", name: "British Pound", rateFromUsd: 0.79 },
  { code: "INR", symbol: "₹", name: "Indian Rupee", rateFromUsd: 84 },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", rateFromUsd: 1.38 },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", rateFromUsd: 1.54 },
];

export const DAILY_FINE_USD = 0.5;
const CURRENCY_STORAGE_KEY = "libracore_currency_pref";
const CURRENCY_EVENT = "libracore-currency-changed";

export function getCurrencyConfig(code: CurrencyCode): CurrencyConfig {
  return SUPPORTED_CURRENCIES.find((c) => c.code === code) || SUPPORTED_CURRENCIES[0];
}

export function getStoredCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "USD";
  try {
    const val = localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
    if (val && SUPPORTED_CURRENCIES.some((c) => c.code === val)) {
      return val;
    }
  } catch {}
  return "USD";
}

export function setStoredCurrency(code: CurrencyCode): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    window.dispatchEvent(new CustomEvent(CURRENCY_EVENT, { detail: code }));
  } catch {}
}

/** Convert a USD base amount into the selected display currency */
export function formatCurrency(usdAmount: number, code: CurrencyCode = "USD"): string {
  const cfg = getCurrencyConfig(code);
  const converted = (Number(usdAmount) || 0) * cfg.rateFromUsd;
  const decimals = code === "BDT" || code === "INR" ? (converted % 1 === 0 ? 0 : 2) : 2;
  return `${cfg.symbol}${converted.toFixed(decimals)}`;
}

/** Reactive hook for universal currency display across all screens */
export function useCurrency() {
  const [currency, setCurrencyState] = useState<CurrencyCode>("USD");

  useEffect(() => {
    setCurrencyState(getStoredCurrency());

    const handleChange = (e: Event) => {
      const custom = e as CustomEvent<CurrencyCode>;
      if (custom.detail) {
        setCurrencyState(custom.detail);
      } else {
        setCurrencyState(getStoredCurrency());
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === CURRENCY_STORAGE_KEY) {
        setCurrencyState(getStoredCurrency());
      }
    };

    window.addEventListener(CURRENCY_EVENT, handleChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(CURRENCY_EVENT, handleChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    setStoredCurrency(code);
  }, []);

  const format = useCallback(
    (usdAmount: number) => formatCurrency(usdAmount, currency),
    [currency]
  );

  const dailyFineLabel = formatCurrency(DAILY_FINE_USD, currency);

  return {
    currency,
    config: getCurrencyConfig(currency),
    setCurrency,
    format,
    dailyFineLabel,
  };
}
