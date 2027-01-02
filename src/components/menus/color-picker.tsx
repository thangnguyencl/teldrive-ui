import { memo, useRef, useState } from "react";
import { Popover, PopoverContent } from "@tw-material/react";
import TablerColorPicker from "~icons/tabler/color-picker";
import { HexColorPicker } from "react-colorful";
import { t } from "@/i18n";

interface ColorPickerMenuProps {
  color: string;
  setColor: (color: string) => void;
}
export const ColorPickerMenu = memo(({ color, setColor }: ColorPickerMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <Popover
      placement="left-start"
      offset={16}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      triggerRef={triggerRef}
    >
      <button
        ref={triggerRef}
        type="button"
        title={t("chooseColor")}
        aria-label={t("chooseColor")}
        onClick={() => setIsOpen((v) => !v)}
        className="inline-flex items-center justify-center min-w-10 size-10 rounded-xl bg-secondary-container text-on-secondary-container touch-manipulation cursor-pointer active:scale-95"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <TablerColorPicker className="size-5 pointer-events-none" />
      </button>
      <PopoverContent className="flex flex-col gap-2 p-3 bg-surface-container-high border border-outline-variant/30 rounded-[24px] shadow-2xl relative">
        <HexColorPicker className="!w-full !h-40" color={color} onChange={setColor} />
        <div className="flex items-center gap-2 px-1 pt-1">
          <div
            className="size-6 rounded-full border border-outline-variant"
            style={{ backgroundColor: color }}
          />
          <span className="text-sm font-mono font-medium text-on-surface-variant uppercase">
            {color}
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
});
