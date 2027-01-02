import clsx from "clsx";
import type React from "react";
import { memo } from "react";
import { t } from "@/i18n";
import IcOutlineCheckCircle from "~icons/ic/outline-check-circle";
import IcRoundClose from "~icons/ic/round-close";
import IcRoundErrorOutline from "~icons/ic/round-error-outline";
import MdiCancel from "~icons/mdi/cancel";

import { FileUploadStatus } from "@/utils/stores";
import { SafeButton } from "@/components/safe-button";
import type { CircularProgressProps } from "./types";

export const CircularProgress = memo(function CircularProgress({
  progress,
  size = 24,
  strokeWidth = 3,
  className = "",
  showCancel = false,
  onCancel,
  status = FileUploadStatus.NOT_STARTED,
}: CircularProgressProps) {
  const showStatusIcon =
    status === FileUploadStatus.CANCELLED ||
    status === FileUploadStatus.FAILED ||
    status === FileUploadStatus.UPLOADED;

  const effectiveShowCancel = showCancel && !showStatusIcon;

  if (showStatusIcon) {
    return (
      <span
        className={clsx(
          "flex items-center justify-center rounded-full transition-colors duration-300",
          status === FileUploadStatus.CANCELLED && "text-on-surface-variant/50",
          status === FileUploadStatus.FAILED && "text-error",
          status === FileUploadStatus.UPLOADED && "text-primary",
        )}
        style={{ width: Math.max(size, 24), height: Math.max(size, 24) }}
      >
        {status === FileUploadStatus.CANCELLED && <MdiCancel className="size-5" />}
        {status === FileUploadStatus.FAILED && <IcRoundErrorOutline className="size-5" />}
        {status === FileUploadStatus.UPLOADED && <IcOutlineCheckCircle className="size-5" />}
      </span>
    );
  }

  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div
      className={clsx(
        "relative group inline-flex items-center justify-center transition-all duration-300",
        className,
      )}
    >
      <svg
        className="transform transition-transform duration-500 -rotate-90"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-secondary-container/40"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          className={"text-primary transition-all duration-500 ease-[cubic-bezier(0.2,0,0,1)]"}
          strokeLinecap="round"
        />
      </svg>
      {effectiveShowCancel && onCancel && (
        <SafeButton
          isIconOnly
          variant="text"
          onClick={onCancel}
          className="text-primary !size-7 !min-w-7 absolute inset-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity !bg-surface-container-high/90 backdrop-blur-sm"
          aria-label={t("cancelUpload")}
        >
          <IcRoundClose className="size-4" />
        </SafeButton>
      )}
    </div>
  );
});
