import type { FC } from "react";
import { useClipboard } from "@nextui-org/use-clipboard";
import CheckLinearIcon from "~icons/ic/round-check";
import CopyLinearIcon from "~icons/mingcute/copy-2-line";

export interface CopyButtonProps {
  value?: string;
  isDisabled?: boolean;
  className?: string;
}

export const CopyButton: FC<CopyButtonProps> = ({ value, isDisabled, className = "" }) => {
  const { copy, copied } = useClipboard();

  const handleCopy = () => {
    if (isDisabled) return;
    copy(value);
  };

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={handleCopy}
      aria-label={copied ? "Đã sao chép" : "Sao chép"}
      className={`inline-flex items-center justify-center relative size-11 min-w-11 rounded-full bg-secondary-container text-on-secondary-container touch-manipulation cursor-pointer active:scale-95 transition-transform disabled:opacity-50 disabled:pointer-events-none ${className}`}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <CheckLinearIcon
        className="absolute size-6 opacity-0 scale-50  data-[visible=true]:opacity-100 data-[visible=true]:scale-100 transition-transform-opacity"
        data-visible={copied}
      />
      <CopyLinearIcon
        className="absolute size-6 opacity-0 scale-50 data-[visible=true]:opacity-100 data-[visible=true]:scale-100 transition-transform-opacity"
        data-visible={!copied}
      />
    </button>
  );
};
