"use client";

import { Coins } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  SUPPORTED_CURRENCIES,
  useCurrency,
  type CurrencyCode,
} from "@/lib/currency";

export function CurrencySelector({ compact = false }: { compact?: boolean }) {
  const { currency, setCurrency, dailyFineLabel } = useCurrency();

  const handleChange = (val: string) => {
    const code = val as CurrencyCode;
    setCurrency(code);
    const matched = SUPPORTED_CURRENCIES.find((c) => c.code === code);
    toast.success(`Display currency set to ${matched?.code} (${matched?.symbol})`);
  };

  if (compact) {
    return (
      <div className="space-y-1.5 pt-2 border-t border-border/60">
        <div className="flex items-center justify-between gap-2">
          <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
            <Coins className="h-3.5 w-3.5 text-primary" />
            Display Currency
          </Label>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            Late fee: {dailyFineLabel}/day
          </span>
        </div>
        <Select value={currency} onValueChange={handleChange}>
          <SelectTrigger className="h-10 rounded-xl text-xs">
            <SelectValue placeholder="Select currency" />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code} className="text-xs">
                {c.symbol} — {c.code} ({c.name})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 sm:p-6 shadow-2xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <Coins className="h-4 w-4 text-primary" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Currency &amp; Display Preferences
          </h3>
        </div>
        <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
          Overdue fee preview: <strong className="text-foreground">{dailyFineLabel}/day</strong>
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Choose your preferred currency. All overdue fines and library fee notices across the site will display in this currency.
      </p>

      <div className="max-w-xs space-y-1.5">
        <Label htmlFor="currency-pref" className="text-xs font-semibold">
          Preferred Currency
        </Label>
        <Select value={currency} onValueChange={handleChange}>
          <SelectTrigger id="currency-pref" className="h-11 sm:h-10 rounded-xl text-xs">
            <SelectValue placeholder="Select currency" />
          </SelectTrigger>
          <SelectContent>
            {SUPPORTED_CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code} className="text-xs">
                {c.symbol} — {c.code} ({c.name})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
