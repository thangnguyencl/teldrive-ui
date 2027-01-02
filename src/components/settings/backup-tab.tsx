import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input, Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, Switch } from "@tw-material/react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import IcBaselineBackup from "~icons/ic/baseline-backup";
import IcBaselineRestore from "~icons/ic/baseline-restore";
import IcBaselineDownload from "~icons/ic/baseline-download";
import IcBaselineUpload from "~icons/ic/baseline-upload";
import IcBaselineCloudUpload from "~icons/ic/baseline-cloud-upload";
import IcBaselineHistory from "~icons/ic/baseline-history";
import clsx from "clsx";

import { $api } from "@/utils/api";
import { SafeButton } from "@/components/safe-button";
import { TelegramReauthModal } from "@/components/modals/telegram-reauth";
import { t } from "@/i18n";
import type { components } from "@/lib/api";
import { scrollbarClasses } from "@/utils/classes";

type BackupPreview = components["schemas"]["BackupPreview"];
type BackupImportReport = components["schemas"]["BackupImportReport"];
type ChannelAccess = components["schemas"]["ChannelAccess"];
type BackupChannelSendResult = components["schemas"]["BackupChannelSendResult"];
type BackupChannelJob = components["schemas"]["BackupChannelJob"];
type BackupChannelLatest = components["schemas"]["BackupChannelLatest"];
type BackupChannelRestoreResult = components["schemas"]["BackupChannelRestoreResult"];

function formatBytes(n: number): string {
  if (!n || n <= 0) return "0 MB";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = n;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(size >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

// Normalize the channel id: accept the Telegram "-100xxxxxxxxxx" form as
// well as the plain id stored in Teldrive DB.
function normalizeChannelId(raw: string): number {
  let v = raw.trim();
  if (!v) return 0;
  v = v.replace(/^-?100(?=\d{6,})/, "");
  v = v.replace(/^-/, "");
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    if (data?.message) return data.message;
  } catch {
    // not json
  }
  return res.statusText || fallback;
}

const ChannelRow = ({ c }: { c: ChannelAccess }) => (
  <div className="flex items-start justify-between gap-3 px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/30">
    <div className="min-w-0">
      <p className="text-sm font-medium text-on-surface truncate">
        {c.channel_name || t("backupChannelUnknown")} · ID {c.channel_id}
      </p>
      {c.error && <p className="text-xs text-error break-words">{c.error}</p>}
    </div>
    <span
      className={clsx(
        "text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap",
        c.accessible
          ? "bg-secondary-container text-on-secondary-container"
          : "bg-error-container text-on-error-container",
      )}
    >
      {c.accessible ? t("backupChannelOk") : t("backupChannelMissing")}
    </span>
  </div>
);

const BackupTab = memo(() => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [report, setReport] = useState<BackupImportReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreLoading, setIsPreLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [includeDbDump, setIncludeDbDump] = useState(false);
  const [restoreDbDump, setRestoreDbDump] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);

  const exportBundle = $api.useMutation("post", "/backup/export");
  const queryClient = useQueryClient();

  // ---- Telegram channel backup / restore state ----
  const [sendToChannel, setSendToChannel] = useState(false);
  const [channelId, setChannelId] = useState<string>("");
  const [customChannelId, setCustomChannelId] = useState<string>("");
  const [isChannelSending, setIsChannelSending] = useState(false);
  const [sendResult, setSendResult] = useState<BackupChannelSendResult | null>(null);

  const [scanChannelId, setScanChannelId] = useState<string>("");
  const [scanCustomChannelId, setScanCustomChannelId] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [latest, setLatest] = useState<BackupChannelLatest | null>(null);
  const [latestChannelName, setLatestChannelName] = useState<string>("");
  const [channelRestoreConfirmOpen, setChannelRestoreConfirmOpen] = useState(false);
  const [isChannelRestoring, setIsChannelRestoring] = useState(false);
  const [channelRestoreDbDump, setChannelRestoreDbDump] = useState(false);

  const channelsQuery = $api.useQuery("get", "/users/channels");
  const channels = useMemo(
    () => (Array.isArray(channelsQuery.data) ? channelsQuery.data : []),
    [channelsQuery.data],
  );
  const effectiveChannelId = useMemo(
    () => normalizeChannelId(customChannelId.trim() || channelId),
    [channelId, customChannelId],
  );
  const effectiveScanChannelId = useMemo(
    () => normalizeChannelId(scanCustomChannelId.trim() || scanChannelId),
    [scanChannelId, scanCustomChannelId],
  );

  // default channel selections once channels load
  useEffect(() => {
    if (channels.length === 0) return;
    const firstId = channels[0].channelId ? String(channels[0].channelId) : "";
    if (!firstId) return;
    setChannelId((v) => v || firstId);
    setScanChannelId((v) => v || firstId);
  }, [channels]);

  // ---- async channel job helpers ----
  const [sendJobStage, setSendJobStage] = useState<string>("");
  const [sendJobProgress, setSendJobProgress] = useState<number>(0);
  const [sendJobError, setSendJobError] = useState<string>("");
  const [sendJobId, setSendJobId] = useState<string>("");
  const [scanError, setScanError] = useState<string>("");
  const [restoreJobStage, setRestoreJobStage] = useState<string>("");
  const [restoreJobError, setRestoreJobError] = useState<string>("");
  const sendAbortRef = useRef<AbortController | null>(null);
  const scanAbortRef = useRef<AbortController | null>(null);
  const restoreAbortRef = useRef<AbortController | null>(null);

  const stageLabel = (stage: string): string => {
    switch (stage) {
      case "queued":
        return t("backupJobStageQueued");
      case "packaging":
        return t("backupJobStagePackaging");
      case "resolving_channel":
        return t("backupJobStageResolvingChannel");
      case "uploading":
        return t("backupJobStageUploading");
      case "searching":
        return t("backupJobStageSearching");
      case "downloading":
        return t("backupJobStageDownloading");
      case "restoring":
        return t("backupJobStageRestoring");
      case "done":
        return t("backupJobStageDone");
      case "failed":
        return t("backupJobStageFailed");
      default:
        return stage || "";
    }
  };

  // fetchJson with timeout + abort: used for quick requests (start job, poll)
  const fetchJson = async <T,>(url: string, init: RequestInit, signal: AbortSignal, timeoutMs: number): Promise<T> => {
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    signal.addEventListener("abort", onAbort, { once: true });
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      if (!res.ok) {
        const msg = await readErrorMessage(res, `HTTP ${res.status}`);
        throw new Error(`HTTP ${res.status}: ${msg}`);
      }
      return (await res.json()) as T;
    } catch (error) {
      if (ctrl.signal.aborted) {
        if (signal.aborted) throw new Error("aborted");
        throw new Error(`timeout after ${Math.round(timeoutMs / 1000)}s`);
      }
      throw error;
    } finally {
      window.clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    }
  };

  const pollChannelJob = async <T,>(
    jobId: string,
    signal: AbortSignal,
    onUpdate: (job: BackupChannelJob) => void,
    maxDurationMs: number,
  ): Promise<T> => {
    const startedAt = Date.now();
    let delay = 1000;
    while (true) {
      if (signal.aborted) throw new Error("aborted");
      if (Date.now() - startedAt > maxDurationMs) throw new Error(t("backupChannelJobTimeout"));
      await new Promise((r) => window.setTimeout(r, delay));
      delay = Math.min(delay + 500, 3000);
      const job = await fetchJson<BackupChannelJob>(
        `/api/backup/channel/jobs/${encodeURIComponent(jobId)}`,
        { method: "GET" },
        signal,
        20_000,
      );
      onUpdate(job);
      if (job.status === "done") return job as unknown as T;
      if (job.status === "failed") {
        const code = job.error_code ? ` (HTTP ${job.error_code})` : "";
        throw new Error(`${job.message || t("backupChannelSendFailed")}${code}`);
      }
    }
  };

  const onCancelSend = useCallback(() => {
    sendAbortRef.current?.abort();
    setIsChannelSending(false);
    setSendJobStage("");
    setSendJobProgress(0);
    setSendJobError("");
    toast(t("backupChannelSendCanceled"));
  }, []);

  const onSendToChannel = useCallback(async () => {
    const norm = effectiveChannelId;
    if (norm === 0) {
      toast.error(t("backupChannelRequired"));
      return;
    }
    sendAbortRef.current?.abort();
    const ctrl = new AbortController();
    sendAbortRef.current = ctrl;
    setIsChannelSending(true);
    setSendResult(null);
    setSendJobError("");
    setSendJobId("");
    setSendJobStage("queued");
    setSendJobProgress(0);
    try {
      const started = await fetchJson<BackupChannelJob>(
        "/api/backup/channel/send",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId: norm,
            include_db_dump: includeDbDump,
            include_secrets: false,
          }),
        },
        ctrl.signal,
        20_000,
      );
      setSendJobId(started.job_id);
      const done = await pollChannelJob<BackupChannelJob>(
        started.job_id,
        ctrl.signal,
        (job) => {
          setSendJobStage(job.stage);
          setSendJobProgress(job.progress ?? 0);
        },
        60 * 60 * 1000,
      );
      if (done.send) {
        setSendResult(done.send as BackupChannelSendResult);
      }
      setScanChannelId(String(norm));
      toast.success(t("backupChannelSent"));
    } catch (error) {
      if (ctrl.signal.aborted) {
        // user canceled: state already reset by onCancelSend
        return;
      }
      const msg = error instanceof Error ? error.message : t("backupChannelSendFailed");
      setSendJobError(msg);
      setSendJobStage("");
      toast.error(msg);
    } finally {
      if (sendAbortRef.current === ctrl) {
        sendAbortRef.current = null;
      }
      setIsChannelSending(false);
      setSendJobProgress(0);
    }
  }, [effectiveChannelId, includeDbDump]);

  const onFindLatestOnChannel = useCallback(async () => {
    const norm = effectiveScanChannelId;
    if (norm === 0) {
      toast.error(t("backupChannelRequired"));
      return;
    }
    scanAbortRef.current?.abort();
    const ctrl = new AbortController();
    scanAbortRef.current = ctrl;
    setIsScanning(true);
    setLatest(null);
    setReport(null);
    setScanError("");
    setConfirmOpen(false);
    try {
      const data = await fetchJson<BackupChannelLatest>(
        `/api/backup/channel/latest?channelId=${encodeURIComponent(String(norm))}`,
        { method: "GET" },
        ctrl.signal,
        3 * 60 * 1000,
      );
      if (!data.found) {
        setLatest(data);
        const msg = data.message || t("backupChannelNotFound");
        setScanError(msg);
        toast.error(msg);
        return;
      }
      setLatest(data);
      const ch = channels.find((c) => c.channelId === data.channel_id);
      setLatestChannelName(data.channel_name || ch?.channelName || "");
    } catch (error) {
      if (ctrl.signal.aborted) return;
      const msg = error instanceof Error ? error.message : t("backupChannelSearchFailed");
      setScanError(msg);
      toast.error(msg);
    } finally {
      if (scanAbortRef.current === ctrl) scanAbortRef.current = null;
      setIsScanning(false);
    }
  }, [effectiveScanChannelId, channels]);

  const onCancelRestore = useCallback(() => {
    restoreAbortRef.current?.abort();
    setIsChannelRestoring(false);
    setRestoreJobStage("");
    setRestoreJobError("");
  }, []);

  const onChannelRestore = useCallback(async () => {
    if (!latest?.found || !latest.message_id) return;
    const norm = effectiveScanChannelId || (latest.channel_id ?? 0);
    if (norm === 0) {
      toast.error(t("backupChannelRequired"));
      return;
    }
    setChannelRestoreConfirmOpen(false);
    restoreAbortRef.current?.abort();
    const ctrl = new AbortController();
    restoreAbortRef.current = ctrl;
    setIsChannelRestoring(true);
    setRestoreJobError("");
    setRestoreJobStage("queued");
    try {
      const started = await fetchJson<BackupChannelJob>(
        "/api/backup/channel/restore",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId: norm,
            messageId: latest.message_id,
            restore_db_dump: channelRestoreDbDump,
          }),
        },
        ctrl.signal,
        20_000,
      );
      const done = await pollChannelJob<BackupChannelJob>(
        started.job_id,
        ctrl.signal,
        (job) => setRestoreJobStage(job.stage),
        60 * 60 * 1000,
      );
      const result = (done.restore ?? null) as BackupChannelRestoreResult | null;
      if (result) {
        setPreview(result.preview as BackupPreview);
        setReport(result.report as BackupImportReport);
        setSelectedFile(null);
      }
      toast.success(t("backupChannelRestored"));
      queryClient.invalidateQueries({ queryKey: ["Files_list"] });
    } catch (error) {
      if (ctrl.signal.aborted) return;
      const msg = error instanceof Error ? error.message : t("backupChannelRestoreFailed");
      setRestoreJobError(msg);
      setRestoreJobStage("");
      toast.error(msg);
    } finally {
      if (restoreAbortRef.current === ctrl) restoreAbortRef.current = null;
      setIsChannelRestoring(false);
    }
  }, [effectiveScanChannelId, latest, channelRestoreDbDump, queryClient]);

  const onExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/backup/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ include_secrets: false, include_db_dump: includeDbDump }),
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, t("backupExportFailed")));
      }
      const cd = res.headers.get("Content-Disposition") || "";
      const match = /filename="([^"]+)"/.exec(cd);
      let filename = match ? match[1] : "teldrive-backup.tar.gz";
      // Chrome Android/download managers sometimes drop a trailing ".gz" from
      // the download attribute; always keep the bundle name ending in .tar.gz.
      if (!filename.endsWith(".tar.gz")) {
        filename = filename.replace(/\.tar$/, ".tar.gz");
        if (!filename.endsWith(".tar.gz")) {
          filename = `${filename}.tar.gz`;
        }
      }
      // Force a plain binary blob so the browser does not treat the response
      // as already-compressed content and unzip/rename it locally.
      const raw = await res.blob();
      const blob = new Blob([raw], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoking synchronously right after click() can abort the download on
      // Chrome Android; keep the object URL alive for a short while.
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      toast.success(t("backupExported"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("backupExportFailed"));
    } finally {
      setIsExporting(false);
    }
  }, [includeDbDump]);

  const onPickFile = useCallback(async (file: File | null) => {
    setSelectedFile(file);
    setPreview(null);
    setReport(null);
    if (!file) return;
    setIsPreLoading(true);
    try {
      const res = await fetch("/api/backup/preview", {
        method: "POST",
        headers: { "Content-Type": "application/gzip" },
        body: file,
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, t("backupPreviewFailed")));
      }
      const data = (await res.json()) as BackupPreview;
      setPreview(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("backupPreviewFailed"));
    } finally {
      setIsPreLoading(false);
    }
  }, []);

  const onImport = useCallback(async () => {
    if (!selectedFile) return;
    setConfirmOpen(false);
    setIsImporting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/gzip" };
      if (restoreDbDump) {
        headers["X-Restore-DB"] = "1";
      }
      const res = await fetch("/api/backup/import", {
        method: "POST",
        headers,
        body: selectedFile,
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, t("backupImportFailed")));
      }
      const data = (await res.json()) as BackupImportReport;
      setReport(data);
      toast.success(t("backupImported"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("backupImportFailed"));
    } finally {
      setIsImporting(false);
    }
  }, [selectedFile, restoreDbDump]);

  const incompatible = preview && !preview.compatible;
  const missingChannels = preview?.channel_access?.filter((c) => !c.accessible) ?? [];
  const missingSession = preview && !preview.has_telegram_session;

  return (
    <div className={clsx("flex flex-col gap-6 p-2 sm:p-4 h-full overflow-y-auto", scrollbarClasses)}>
      {/* Export */}
      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50 flex flex-col gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="p-3 rounded-2xl bg-secondary-container shrink-0">
            <IcBaselineBackup className="size-6 text-on-secondary-container" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold mb-1">{t("backupExportTitle")}</h3>
            <p className="text-sm text-on-surface-variant">{t("backupExportDesc")}</p>
          </div>
        </div>
        <p className="text-xs text-on-surface-variant">{t("backupExportNote")}</p>
        <p className="text-xs text-on-surface-variant">{t("backupMetadataOnlyNote")}</p>
        <div
          role="button"
          tabIndex={0}
          aria-pressed={includeDbDump}
          onClick={() => setIncludeDbDump((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIncludeDbDump((v) => !v);
            }
          }}
          className="flex items-start justify-between gap-3 w-full cursor-pointer select-none touch-manipulation rounded-2xl -m-1 p-1 active:bg-on-surface/5"
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface break-words">{t("backupIncludeDbDump")}</p>
            <p className="text-xs text-on-surface-variant break-words mt-0.5">{t("backupIncludeDbDumpDesc")}</p>
          </div>
          <span
            className="flex items-center justify-center min-w-12 min-h-12 -my-2 -mr-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <Switch
              size="sm"
              aria-label={t("backupIncludeDbDump")}
              isSelected={includeDbDump}
              onValueChange={setIncludeDbDump}
            />
          </span>
        </div>
        {includeDbDump && (
          <p className="text-xs text-amber-600 dark:text-amber-400 break-words">{t("backupChannelDbDumpSlowWarning")}</p>
        )}
        <p className="text-xs text-on-surface-variant break-words">{t("backupChannelSecurityNote")}</p>
        <div
          role="button"
          tabIndex={0}
          aria-pressed={sendToChannel}
          onClick={() => setSendToChannel((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSendToChannel((v) => !v);
            }
          }}
          className="flex items-start justify-between gap-3 w-full cursor-pointer select-none touch-manipulation rounded-2xl -m-1 p-1 active:bg-on-surface/5"
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-on-surface break-words">{t("backupSendToChannel")}</p>
            <p className="text-xs text-on-surface-variant break-words mt-0.5">{t("backupSendToChannelDesc")}</p>
          </div>
          <span
            className="flex items-center justify-center min-w-12 min-h-12 -my-2 -mr-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <Switch
              size="sm"
              aria-label={t("backupSendToChannel")}
              isSelected={sendToChannel}
              onValueChange={setSendToChannel}
            />
          </span>
        </div>

        {sendToChannel && (
          <div className="flex flex-col gap-3 rounded-2xl p-3 sm:p-4 bg-surface-container border border-outline-variant/30">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-on-surface">{t("backupChannelSelect")}</span>
              <select
                value={channelId}
                disabled={channels.length === 0}
                onChange={(e) => {
                  setChannelId(e.target.value);
                  if (e.target.value) setCustomChannelId("");
                }}
                className="w-full min-h-11 rounded-2xl bg-surface-container-high px-3 py-2.5 text-sm text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
              >
                <option value="">{channels.length === 0 ? t("backupChannelNoChannels") : t("backupChannelSelectPlaceholder")}</option>
                {channels.map((c) => (
                  <option key={c.channelId} value={String(c.channelId ?? "")}>
                    {c.channelName || t("backupChannelUnknown")} — {c.channelId}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label={t("backupChannelCustomId")}
              placeholder={t("backupChannelCustomIdPlaceholder")}
              value={customChannelId}
              inputMode="numeric"
              autoComplete="off"
              onValueChange={(v) => {
                setCustomChannelId(v);
                if (v.trim()) setChannelId("");
              }}
              classNames={{
                inputWrapper:
                  "bg-surface-container-high group-data-[focus=true]:bg-surface-container-high border-none",
              }}
            />
            <p className="text-xs text-on-surface-variant break-words">{t("backupChannelIdHint")}</p>
            <div className="flex flex-col sm:flex-row gap-2">
              {!isChannelSending ? (
                <SafeButton
                  variant="filled"
                  className="w-full sm:w-auto sm:self-start"
                  disabled={effectiveChannelId === 0}
                  startContent={<IcBaselineCloudUpload className="size-5 shrink-0" />}
                  onClick={onSendToChannel}
                >
                  {sendJobError ? t("backupChannelRetry") : t("backupChannelSendButton")}
                </SafeButton>
              ) : (
                <>
                  <SafeButton
                    variant="filled"
                    className="w-full sm:w-auto sm:self-start"
                    isLoading
                  >
                    {sendJobStage ? stageLabel(sendJobStage) : t("backupChannelSending")}
                  </SafeButton>
                  <SafeButton variant="text" className="w-full sm:w-auto" onClick={onCancelSend}>
                    {t("backupChannelCancel")}
                  </SafeButton>
                </>
              )}
            </div>
            {isChannelSending && (
              <div className="flex flex-col gap-1">
                <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${Math.max(5, Math.min(100, sendJobProgress || 5))}%` }}
                  />
                </div>
                <p className="text-xs text-on-surface-variant">
                  {sendJobId ? `Job ${sendJobId.slice(0, 8)}… · ` : ""}
                  {sendJobProgress > 0 ? `${sendJobProgress}%` : ""}
                </p>
              </div>
            )}
            {!isChannelSending && sendJobError && (
              <div className="rounded-xl p-3 bg-error-container/40 border border-error/40 text-sm text-on-error-container break-words">
                <p className="font-medium mb-1">{t("backupChannelSendFailed")}</p>
                <p className="text-xs break-words">{sendJobError}</p>
              </div>
            )}
          </div>
        )}

        <SafeButton
          variant="filledTonal"
          className="w-full sm:w-auto sm:self-start min-h-11 touch-manipulation cursor-pointer"
          isLoading={isExporting || exportBundle.isPending}
          startContent={<IcBaselineDownload className="size-5 shrink-0" />}
          onClick={onExport}
        >
          {isExporting ? t("backupExporting") : t("backupExportButton")}
        </SafeButton>
        {sendResult && (
          <div className="rounded-2xl p-4 bg-secondary-container/40 border border-secondary-container flex flex-col gap-1.5 text-sm">
            <p className="font-semibold text-on-surface">{t("backupChannelSendResultTitle")}</p>
            <p className="break-words">
              {t("backupChannelSendResultChannel")}:{" "}
              <span className="text-on-surface font-medium">
                {sendResult.channel_name ? `${sendResult.channel_name} ` : ""}(ID {sendResult.channel_id})
              </span>
            </p>
            <p>
              {t("backupChannelSendResultMessageId")}:{" "}
              <span className="text-on-surface font-medium">{sendResult.message_id}</span>
            </p>
            <p className="break-all">
              {t("backupChannelSendResultFileName")}:{" "}
              <span className="text-on-surface font-medium">{sendResult.file_name}</span>
            </p>
            <p>
              {t("backupChannelSendResultSize")}:{" "}
              <span className="text-on-surface font-medium">{formatBytes(sendResult.size)}</span>
              {sendResult.has_db_dump ? ` · ${t("backupChannelLatestHasDbDump")}: ${t("backupChannelLatestYes")}` : ""}
            </p>
            <p className="break-all text-xs">
              {t("backupChannelSendResultSha")}: <span className="font-mono text-on-surface">{sendResult.sha256}</span>
            </p>
            {sendResult.caption && (
              <p className="text-xs text-on-surface-variant whitespace-pre-wrap break-words">
                {t("backupChannelSendResultCaption")}:
                {"\n"}
                {sendResult.caption}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Import */}
      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50 flex flex-col gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="p-3 rounded-2xl bg-secondary-container shrink-0">
            <IcBaselineRestore className="size-6 text-on-secondary-container" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold mb-1">{t("backupImportTitle")}</h3>
            <p className="text-sm text-on-surface-variant">{t("backupImportDesc")}</p>
          </div>
        </div>

        {/* Channel restore: find latest backup on a Telegram channel */}
        <div className="flex flex-col gap-3 rounded-2xl p-3 sm:p-4 bg-surface-container border border-outline-variant/30">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-secondary-container shrink-0">
              <IcBaselineHistory className="size-5 text-on-secondary-container" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-on-surface">{t("backupChannelSearchLatest")}</p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                {t("backupChannelSectionDesc")}
              </p>
            </div>
          </div>
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-on-surface">{t("backupChannelScanChannel")}</span>
            <select
              value={scanChannelId}
              disabled={channels.length === 0}
              onChange={(e) => {
                setScanChannelId(e.target.value);
                if (e.target.value) setScanCustomChannelId("");
              }}
              className="w-full min-h-11 rounded-2xl bg-surface-container-high px-3 py-2.5 text-sm text-on-surface border border-outline-variant/40 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
            >
              <option value="">
                {channels.length === 0 ? t("backupChannelNoChannels") : t("backupChannelSelectPlaceholder")}
              </option>
              {channels.map((c) => (
                <option key={c.channelId} value={String(c.channelId ?? "")}>
                  {c.channelName || t("backupChannelUnknown")} — {c.channelId}
                </option>
              ))}
            </select>
          </label>
          <Input
            label={t("backupChannelCustomId")}
            placeholder={t("backupChannelCustomIdPlaceholder")}
            value={scanCustomChannelId}
            inputMode="numeric"
            autoComplete="off"
            onValueChange={(v) => {
              setScanCustomChannelId(v);
              if (v.trim()) setScanChannelId("");
            }}
            classNames={{
              inputWrapper:
                "bg-surface-container-high group-data-[focus=true]:bg-surface-container-high border-none",
            }}
          />
          <SafeButton
            variant="filledTonal"
            className="w-full sm:w-auto sm:self-start"
            isLoading={isScanning}
            disabled={isScanning || effectiveScanChannelId === 0}
            startContent={<IcBaselineHistory className="size-5 shrink-0" />}
            onClick={onFindLatestOnChannel}
          >
            {isScanning ? t("backupChannelSearching") : t("backupChannelSearchLatest")}
          </SafeButton>

          {latest && latest.found && (
            <div className="rounded-2xl p-4 bg-surface-container-high border border-outline-variant/30 flex flex-col gap-2 text-sm">
              <p className="font-semibold text-on-surface">
                {t("backupChannelLatestTitle")}
                {latestChannelName ? ` — ${latestChannelName}` : ""}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <p className="break-all">
                  <span className="text-on-surface-variant">{t("backupChannelLatestFile")}: </span>
                  <span className="font-medium">{latest.file_name}</span>
                </p>
                <p>
                  <span className="text-on-surface-variant">{t("backupChannelLatestTime")}: </span>
                  <span className="font-medium">
                    {latest.created_at ? new Date(latest.created_at).toLocaleString() : "—"}
                  </span>
                </p>
                <p>
                  <span className="text-on-surface-variant">{t("backupChannelLatestSize")}: </span>
                  <span className="font-medium">{formatBytes(latest.file_size ?? 0)}</span>
                </p>
                <p>
                  <span className="text-on-surface-variant">{t("backupChannelLatestHasDbDump")}: </span>
                  <span className="font-medium">
                    {latest.has_db_dump ? t("backupChannelLatestYes") : t("backupChannelLatestNo")}
                  </span>
                </p>
                <p>
                  <span className="text-on-surface-variant">{t("backupChannelLatestMessageId")}: </span>
                  <span className="font-medium">{latest.message_id}</span>
                </p>
                <p className="break-all">
                  <span className="text-on-surface-variant">{t("backupChannelLatestSha")}: </span>
                  <span className="font-mono text-xs">{latest.sha256 || "—"}</span>
                </p>
              </div>
              {latest.caption && (
                <p className="text-xs text-on-surface-variant whitespace-pre-wrap break-words border-t border-outline-variant/30 pt-2">
                  {latest.caption}
                </p>
              )}
              {latest.has_db_dump && (
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={channelRestoreDbDump}
                  onClick={() => setChannelRestoreDbDump((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setChannelRestoreDbDump((v) => !v);
                    }
                  }}
                  className="flex items-start justify-between gap-3 mt-1 w-full cursor-pointer select-none touch-manipulation rounded-xl -m-1 p-1 active:bg-on-surface/5"
                >
                  <span className="text-sm flex-1 min-w-0 break-words">{t("backupRestoreDbDump")}</span>
                  <span
                    className="flex items-center justify-center min-w-12 min-h-12 -my-2 -mr-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Switch
                      size="sm"
                      aria-label={t("backupRestoreDbDump")}
                      isSelected={channelRestoreDbDump}
                      onValueChange={setChannelRestoreDbDump}
                    />
                  </span>
                </div>
              )}
              {!isChannelRestoring ? (
                <SafeButton
                  variant="filled"
                  className="w-full sm:w-auto sm:self-start mt-1"
                  startContent={<IcBaselineRestore className="size-5 shrink-0" />}
                  onClick={() => setChannelRestoreConfirmOpen(true)}
                >
                  {t("backupChannelRestoreFromChannel")}
                </SafeButton>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2 mt-1">
                  <SafeButton variant="filled" className="w-full sm:w-auto" isLoading>
                    {restoreJobStage ? stageLabel(restoreJobStage) : t("backupChannelRestoring")}
                  </SafeButton>
                  <SafeButton variant="text" className="w-full sm:w-auto" onClick={onCancelRestore}>
                    {t("backupChannelCancelJob")}
                  </SafeButton>
                </div>
              )}
              {!isChannelRestoring && restoreJobError && (
                <div className="rounded-xl p-3 bg-error-container/40 border border-error/40 text-sm text-on-error-container break-words">
                  <p className="font-medium mb-1">{t("backupChannelRestoreFailed")}</p>
                  <p className="text-xs break-words">{restoreJobError}</p>
                </div>
              )}
            </div>
          )}
          {scanError && !isScanning && (
            <p className="text-sm text-error break-words">{scanError}</p>
          )}
          {latest && !latest.found && !scanError && (
            <p className="text-sm text-error break-words">{latest.message || t("backupChannelNotFound")}</p>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".tar.gz,.tgz,application/gzip"
          className="hidden"
          onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
        />
        <SafeButton
          variant="filledTonal"
          className="w-full sm:w-auto sm:self-start min-h-11 touch-manipulation cursor-pointer"
          startContent={<IcBaselineUpload className="size-5 shrink-0" />}
          disabled={isPreLoading || isImporting}
          onClick={() => fileInputRef.current?.click()}
        >
          {selectedFile ? t("backupChangeFile") : t("backupChooseFile")}
        </SafeButton>

        {selectedFile && (
          <p className="text-sm text-on-surface">
            {t("backupSelectedFile")}: <span className="font-medium">{selectedFile.name}</span> (
            {formatBytes(selectedFile.size)})
          </p>
        )}
        {isPreLoading && <p className="text-sm text-on-surface-variant">{t("backupPreviewLoading")}</p>}

        {preview && (
          <div className="flex flex-col gap-4 mt-2">
            <div
              className={clsx(
                "rounded-2xl p-4 border text-sm",
                incompatible
                  ? "bg-error-container/40 border-error/40 text-on-error-container"
                  : "bg-secondary-container/40 border-secondary-container text-on-surface",
              )}
            >
              <p className="font-semibold mb-1">
                {incompatible ? t("backupIncompatible") : t("backupCompatible")}
              </p>
              {preview.message && <p className="break-words">{preview.message}</p>}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
              <Stat label={t("backupStatFolders")} value={String(preview.folder_count)} />
              <Stat label={t("backupStatFiles")} value={String(preview.file_count)} />
              <Stat label={t("backupStatSize")} value={formatBytes(preview.total_size)} />
              <Stat
                label={t("backupStatSchema")}
                value={`v${preview.manifest.schema_version}`}
              />
            </div>

            <div className="text-sm text-on-surface-variant">
              <p>
                {t("backupExportedAt")}:{" "}
                <span className="text-on-surface">
                  {new Date(preview.manifest.exported_at).toLocaleString()}
                </span>
              </p>
              {preview.source_user_name && (
                <p>
                  {t("backupSourceUser")}:{" "}
                  <span className="text-on-surface">{preview.source_user_name}</span>
                  {preview.source_user_id ? ` (ID ${preview.source_user_id})` : ""}
                </p>
              )}
              <p>
                {t("backupTargetUser")}:{" "}
                <span className="text-on-surface">{t("backupCurrentAdmin")} (ID {preview.target_user_id})</span>
              </p>
              <p className="text-xs mt-1">{t("backupRemapNote")}</p>
            </div>

            {missingSession && (
              <div className="rounded-2xl p-4 bg-error-container/40 border border-error/40 text-sm text-on-error-container">
                <p className="font-semibold mb-1">{t("backupNoSessionTitle")}</p>
                <p>{t("backupNoSessionDesc")}</p>
              </div>
            )}

            {preview.channel_ids.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-on-surface">{t("backupChannelsTitle")}</p>
                <p className="text-xs text-on-surface-variant">{t("backupChannelsDesc")}</p>
                <div className="flex flex-col gap-2">
                  {preview.channel_access && preview.channel_access.length > 0
                    ? preview.channel_access.map((c) => <ChannelRow key={c.channel_id} c={c} />)
                    : preview.channel_ids.map((id) => (
                        <ChannelRow key={id} c={{ channel_id: id, accessible: false }} />
                      ))}
                </div>
                {missingChannels.length > 0 && (
                  <p className="text-xs text-error">
                    {t("backupMissingChannelsWarn")}: {missingChannels.map((c) => c.channel_id).join(", ")}
                  </p>
                )}
              </div>
            )}

            {preview.has_db_dump && (
              <div className="rounded-2xl p-4 bg-secondary-container/40 border border-secondary-container text-sm text-on-surface">
                <p className="font-semibold mb-1">{t("backupBundleHasDbDump")}</p>
                <p className="text-xs text-on-surface-variant">
                  {t("backupBundleHasDbDumpDesc")}
                  {preview.db_dump_size_bytes ? ` (${formatBytes(preview.db_dump_size_bytes)})` : ""}
                </p>
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={restoreDbDump}
                  onClick={() => setRestoreDbDump((v) => !v)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setRestoreDbDump((v) => !v);
                    }
                  }}
                  className="flex items-start justify-between gap-3 mt-3 w-full cursor-pointer select-none touch-manipulation rounded-xl -m-1 p-1 active:bg-on-surface/5"
                >
                  <span className="text-sm flex-1 min-w-0 break-words">{t("backupRestoreDbDump")}</span>
                  <span
                    className="flex items-center justify-center min-w-12 min-h-12 -my-2 -mr-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Switch
                      size="sm"
                      aria-label={t("backupRestoreDbDump")}
                      isSelected={restoreDbDump}
                      onValueChange={setRestoreDbDump}
                    />
                  </span>
                </div>
              </div>
            )}

            {preview.warnings && preview.warnings.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-on-surface-variant space-y-1">
                {preview.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
              <SafeButton
                variant="filled"
                className="w-full sm:w-auto min-h-11 touch-manipulation cursor-pointer"
                disabled={incompatible || isImporting || isPreLoading}
                isLoading={isImporting}
                onClick={() => setConfirmOpen(true)}
              >
                {isImporting ? t("backupImporting") : t("backupImportButton")}
              </SafeButton>
              <SafeButton
                variant="filledTonal"
                className="w-full sm:w-auto min-h-11 touch-manipulation cursor-pointer"
                startContent={<IcBaselineRestore className="size-5 shrink-0" />}
                onClick={() => setReauthOpen(true)}
              >
                {t("reauthConnectButton")}
              </SafeButton>
            </div>
            {incompatible && (
              <p className="text-xs text-error">{t("backupIncompatibleHint")}</p>
            )}
          </div>
        )}

        {report && (
          <div className="rounded-2xl p-4 bg-secondary-container/40 border border-secondary-container flex flex-col gap-2 text-sm">
            <p className="font-semibold text-on-surface">{t("backupReportTitle")}</p>
            <p>
              {t("backupReportSummary")}: {report.folder_count} {t("backupStatFolders").toLowerCase()},{" "}
              {report.file_count} {t("backupStatFiles").toLowerCase()}, {formatBytes(report.total_size)}
            </p>
            <p>
              {t("backupRemappedTo")}: ID {report.remapped_user_id}
              {report.source_user_id ? ` (${t("backupFrom")} ID ${report.source_user_id})` : ""}
            </p>
            {report.channel_ids.length > 0 && (
              <p>
                {t("backupChannelsNeeded")}: {report.channel_ids.join(", ")}
              </p>
            )}
            {report.missing_channels && report.missing_channels.length > 0 && (
              <p className="text-error">
                {t("backupMissingChannelsWarn")}: {report.missing_channels.join(", ")}
              </p>
            )}
            {report.db_restored && (
              <p className="text-xs text-on-surface">
                {t("backupDbRestored")}: {report.db_message || ""}
              </p>
            )}
            {report.warnings && report.warnings.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-on-surface-variant space-y-1">
                {report.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
            <SafeButton
              variant="filledTonal"
              className="w-full sm:w-auto sm:self-start mt-1 min-h-11 touch-manipulation cursor-pointer"
              startContent={<IcBaselineRestore className="size-5 shrink-0" />}
              onClick={() => setReauthOpen(true)}
            >
              {t("reauthConnectButton")}
            </SafeButton>
          </div>
        )}
      </div>

      <Modal
        isOpen={confirmOpen}
        size="md"
        placement="center"
        onClose={() => setConfirmOpen(false)}
        classNames={{ wrapper: "p-2 sm:p-4", base: "bg-surface w-full max-w-[calc(100vw-1rem)] shadow-none" }}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1 pr-10">{t("backupConfirmTitle")}</ModalHeader>
          <ModalBody>
            <p className="text-sm text-on-surface">{t("backupConfirmDesc")}</p>
          </ModalBody>
          <ModalFooter>
            <SafeButton variant="text" className="font-normal" onClick={() => setConfirmOpen(false)}>
              {t("cancel")}
            </SafeButton>
            <SafeButton variant="filledTonal" className="font-normal" onClick={onImport}>
              {t("backupConfirmYes")}
            </SafeButton>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <Modal
        isOpen={channelRestoreConfirmOpen}
        size="md"
        placement="center"
        onClose={() => setChannelRestoreConfirmOpen(false)}
        classNames={{ wrapper: "p-2 sm:p-4", base: "bg-surface w-full max-w-[calc(100vw-1rem)] shadow-none" }}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1 pr-10">{t("backupChannelRestoreConfirmTitle")}</ModalHeader>
          <ModalBody>
            <p className="text-sm text-on-surface break-words">{t("backupChannelRestoreConfirmDesc")}</p>
            {latest?.file_name && (
              <p className="text-sm text-on-surface mt-2 break-all">
                {t("backupChannelLatestFile")}: <span className="font-medium">{latest.file_name}</span>
              </p>
            )}
            {latest?.sha256 && (
              <p className="text-xs text-on-surface-variant mt-1 break-all">
                {t("backupChannelLatestSha")}: <span className="font-mono">{latest.sha256}</span>
              </p>
            )}
          </ModalBody>
          <ModalFooter>
            <SafeButton variant="text" className="w-full sm:w-auto" onClick={() => setChannelRestoreConfirmOpen(false)}>
              {t("cancel")}
            </SafeButton>
            <SafeButton variant="filledTonal" className="w-full sm:w-auto" onClick={onChannelRestore}>
              {t("backupChannelRestoreFromChannel")}
            </SafeButton>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <TelegramReauthModal
        open={reauthOpen}
        onOpenChange={setReauthOpen}
        onSuccess={() => {
          setPreview(null);
          setReport(null);
          setSelectedFile(null);
        }}
      />
    </div>
  );
});

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-surface-container border border-outline-variant/30 px-4 py-3">
    <p className="text-xs text-on-surface-variant">{label}</p>
    <p className="text-lg font-semibold text-on-surface">{value}</p>
  </div>
);

BackupTab.displayName = "BackupTab";

export { BackupTab };
export default BackupTab;
