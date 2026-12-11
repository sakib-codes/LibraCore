"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  HardDrive,
  Shield,
  Save,
  RotateCcw,
  RefreshCw,
  Database,
  Lock,
  Cpu,
  Building2,
  Download,
  BookMarked,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { SUPPORTED_CURRENCIES, formatCurrency, type CurrencyCode } from "@/lib/currency";
import {
  DEFAULT_LIBRARY_SETTINGS,
  useLibrarySettings,
  saveLibrarySettings,
  type LibrarySettings,
} from "@/lib/library-settings";

export function AdminSettingsView() {
  const { user } = useAuth();
  const { settings: liveSettings, loading, source, reload } = useLibrarySettings();
  const [config, setConfig] = useState<LibrarySettings>(DEFAULT_LIBRARY_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setConfig(liveSettings);
  }, [liveSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { savedToDatabase } = await saveLibrarySettings(config, user?.id);
      if (savedToDatabase) {
        toast.success("Library settings saved to Supabase and synced globally.");
      } else {
        toast.success("Settings saved locally. Run the latest migration to sync to Supabase.");
      }
      await reload(true);
    } catch {
      toast.error("Failed to save library settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setConfig(DEFAULT_LIBRARY_SETTINGS);
    setSaving(true);
    try {
      await saveLibrarySettings(DEFAULT_LIBRARY_SETTINGS, user?.id);
      toast.success("Settings restored to library defaults.");
    } finally {
      setSaving(false);
    }
  };

  const handleSyncFromDb = async () => {
    setSyncing(true);
    try {
      await reload(true);
      toast.success("Reloaded latest settings from database.");
    } finally {
      setSyncing(false);
    }
  };

  const handleExportConfig = () => {
    const dataStr =
      "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
    const dl = document.createElement("a");
    dl.setAttribute("href", dataStr);
    dl.setAttribute("download", `libracore_settings_${Date.now()}.json`);
    dl.click();
    toast.success("Library settings exported as JSON.");
  };

  if (loading && !config.repoName) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-xs text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <span>Loading library configuration...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Settings className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-foreground tracking-tight">
              Library Settings &amp; Policies
            </h2>
            <Badge
              variant="outline"
              className="text-[10px] font-medium text-muted-foreground gap-1 whitespace-nowrap"
            >
              <Database className="h-2.5 w-2.5 text-primary" />
              {source === "database" ? "Cloud Synced" : "Local Cache"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Configure circulation limits, late fees, institutional identity, AI defaults, and security rules.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={saving}
            className="h-10 rounded-xl text-xs gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Defaults
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="h-10 rounded-xl text-xs font-semibold gap-1.5 min-w-[128px]"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </Button>
        </div>
      </div>

      {/* Grid of Settings Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Section 1: Circulation & Fine Policies (Core LMS Rules) */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
            <div className="flex items-center gap-2">
              <BookMarked className="h-4 w-4 text-primary" />
              <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                Circulation &amp; Fine Policies
              </h3>
            </div>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              Rate: {formatCurrency(config.dailyFineUsd, config.defaultCurrency)}/day
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="set-loan-days" className="text-xs font-medium text-foreground">
                Default Loan Period (Days)
              </Label>
              <Input
                id="set-loan-days"
                type="number"
                min={1}
                max={90}
                value={config.defaultLoanDays}
                onChange={(e) =>
                  setConfig({ ...config, defaultLoanDays: Number(e.target.value) || 14 })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-max-loans" className="text-xs font-medium text-foreground">
                Max Active Loans / Member
              </Label>
              <Input
                id="set-max-loans"
                type="number"
                min={1}
                max={50}
                value={config.maxActiveLoans}
                onChange={(e) =>
                  setConfig({ ...config, maxActiveLoans: Number(e.target.value) || 5 })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-max-renewals" className="text-xs font-medium text-foreground">
                Max Renewals per Loan
              </Label>
              <Input
                id="set-max-renewals"
                type="number"
                min={0}
                max={10}
                value={config.maxRenewals}
                onChange={(e) =>
                  setConfig({ ...config, maxRenewals: Math.max(0, Number(e.target.value) || 0) })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-daily-fine" className="text-xs font-medium text-foreground">
                Daily Late Fee (USD Base)
              </Label>
              <Input
                id="set-daily-fine"
                type="number"
                min={0}
                step={0.05}
                value={config.dailyFineUsd}
                onChange={(e) =>
                  setConfig({ ...config, dailyFineUsd: Math.max(0, Number(e.target.value) || 0) })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <Label htmlFor="set-currency" className="text-xs font-medium text-foreground">
              Default Library Currency
            </Label>
            <Select
              value={config.defaultCurrency}
              onValueChange={(val) =>
                setConfig({ ...config, defaultCurrency: val as CurrencyCode })
              }
            >
              <SelectTrigger id="set-currency" className="h-11 rounded-xl text-xs">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_CURRENCIES.map((c) => (
                  <SelectItem key={c.code} value={c.code} className="text-xs">
                    {c.code} ({c.symbol}) · {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Section 2: Institutional Identity */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <Building2 className="h-4 w-4 text-primary" />
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Library Identity &amp; Access
            </h3>
          </div>

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="set-repo-name" className="text-xs font-medium text-foreground">
                Library Name
              </Label>
              <Input
                id="set-repo-name"
                value={config.repoName}
                onChange={(e) => setConfig({ ...config, repoName: e.target.value })}
                className="h-11 rounded-xl text-xs"
                placeholder="LibraCore Digital Library"
              />
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="set-institution" className="text-xs font-medium text-foreground">
                  Institution
                </Label>
                <Input
                  id="set-institution"
                  value={config.institution}
                  onChange={(e) => setConfig({ ...config, institution: e.target.value })}
                  className="h-11 rounded-xl text-xs"
                  placeholder="Central Archives"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-email" className="text-xs font-medium text-foreground">
                  Librarian Email
                </Label>
                <Input
                  id="set-email"
                  value={config.archivistEmail}
                  onChange={(e) => setConfig({ ...config, archivistEmail: e.target.value })}
                  className="h-11 rounded-xl text-xs"
                  placeholder="librarian@yourdomain.org"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Access Tier Policy</Label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "open", label: "Open" },
                    { id: "hybrid", label: "Hybrid" },
                    { id: "restricted", label: "Restricted" },
                  ] as const
                ).map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setConfig({ ...config, accessPolicy: tier.id })}
                    className={`h-11 rounded-xl text-xs font-medium border text-center transition-colors duration-150 cursor-pointer ${
                      config.accessPolicy === tier.id
                        ? "bg-primary text-primary-foreground border-primary font-semibold"
                        : "bg-secondary/40 text-muted-foreground border-border/70 hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: AI Engine Governance */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
            <div className="flex items-center gap-2 min-w-0">
              <Cpu className="h-4 w-4 text-primary shrink-0" />
              <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                AI Assistant Governance
              </h3>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] text-primary border-primary/30 bg-primary/5 flex items-center gap-1 font-mono whitespace-nowrap shrink-0"
            >
              <Lock className="h-2.5 w-2.5 shrink-0" /> Model Locked
            </Badge>
          </div>

          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Primary Gemini Model</Label>
                <Input
                  value={config.aiPrimaryModel}
                  disabled
                  className="h-11 rounded-xl text-xs font-mono bg-muted/60 text-foreground cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-ai-timeout" className="text-xs font-medium text-foreground">
                  Request Timeout (ms)
                </Label>
                <Input
                  id="set-ai-timeout"
                  type="number"
                  min={5000}
                  max={60000}
                  step={1000}
                  value={config.aiTimeoutMs}
                  onChange={(e) =>
                    setConfig({ ...config, aiTimeoutMs: Number(e.target.value) || 20000 })
                  }
                  className="h-11 rounded-xl text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-border/60">
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/60 cursor-pointer hover:bg-secondary/50 transition-colors">
                <div className="space-y-0.5 pr-3">
                  <span className="text-xs font-medium text-foreground block">
                    Section-Grounded Prompts
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Optimizes AI Q&amp;A prompts to reduce token usage and latency.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.aiGroundingEnabled}
                  onChange={(e) => setConfig({ ...config, aiGroundingEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-primary accent-primary shrink-0"
                />
              </label>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/60 cursor-pointer hover:bg-secondary/50 transition-colors">
                <div className="space-y-0.5 pr-3">
                  <span className="text-xs font-medium text-foreground block">
                    Auto-Generate Book Abstracts
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Allows librarians to synthesize summaries during upload.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.aiAutoAbstract}
                  onChange={(e) => setConfig({ ...config, aiAutoAbstract: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-primary accent-primary shrink-0"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Section 4: Storage & Member Security */}
        <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-border/60">
            <Shield className="h-4 w-4 text-emerald-500" />
            <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
              Storage Limits &amp; Security
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="set-max-file" className="text-xs font-medium text-foreground">
                Max Book Upload (MB)
              </Label>
              <Input
                id="set-max-file"
                type="number"
                min={1}
                max={500}
                value={config.maxFileSizeMb}
                onChange={(e) =>
                  setConfig({ ...config, maxFileSizeMb: Number(e.target.value) || 50 })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-max-cover" className="text-xs font-medium text-foreground">
                Max Cover Image (MB)
              </Label>
              <Input
                id="set-max-cover"
                type="number"
                min={1}
                max={25}
                value={config.maxCoverSizeMb}
                onChange={(e) =>
                  setConfig({ ...config, maxCoverSizeMb: Number(e.target.value) || 5 })
                }
                className="h-11 rounded-xl text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-border/60">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/60 cursor-pointer hover:bg-secondary/50 transition-colors">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-foreground block">
                  Auto-Approve New Members
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  New registrations receive immediate catalog and borrowing access.
                </span>
              </div>
              <input
                type="checkbox"
                checked={config.autoApproveUsers}
                onChange={(e) => setConfig({ ...config, autoApproveUsers: e.target.checked })}
                className="h-4 w-4 rounded border-border text-primary accent-primary shrink-0"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/60 cursor-pointer hover:bg-secondary/50 transition-colors">
              <div className="space-y-0.5 pr-3">
                <span className="text-xs font-medium text-foreground block">
                  Require Institutional Email
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Restrict self-registration to verified academic email domains.
                </span>
              </div>
              <input
                type="checkbox"
                checked={config.enforceInstitutionalEmail}
                onChange={(e) =>
                  setConfig({ ...config, enforceInstitutionalEmail: e.target.checked })
                }
                className="h-4 w-4 rounded border-border text-primary accent-primary shrink-0"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Maintenance & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-border/80 bg-card shadow-2xs">
        <div className="flex items-center gap-2.5">
          <HardDrive className="h-4 w-4 text-muted-foreground shrink-0" />
          <div>
            <p className="text-xs font-semibold text-foreground">Configuration Maintenance</p>
            <p className="text-[11px] text-muted-foreground">
              Reload live policy values from Supabase or export a JSON backup.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncFromDb}
            disabled={syncing}
            className="h-10 rounded-xl text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing..." : "Sync from Database"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportConfig}
            className="h-10 rounded-xl text-xs gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
        </div>
      </div>
    </form>
  );
}
