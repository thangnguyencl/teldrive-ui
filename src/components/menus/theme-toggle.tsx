import { Dropdown, DropdownItem, DropdownMenu } from "@tw-material/react";
import { useRef, useState } from "react";
import IconPhSun from "~icons/ph/sun";
import IconRiMoonClearLine from "~icons/ri/moon-clear-line";
import IconIcOutlineSettingsBrightness from "~icons/ic/outline-settings-brightness";

import { useTheme } from "@/components/theme-provider";
import { t } from "@/i18n";

export function ThemeToggle() {
  const { setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <Dropdown
      isOpen={open}
      onOpenChange={setOpen}
      triggerRef={triggerRef}
      classNames={{
        content:
          "min-w-40 bg-surface-container-high border border-outline-variant/30 rounded-2xl shadow-2xl",
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("toggleTheme")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex items-center justify-center size-11 min-w-11 rounded-full text-inherit touch-manipulation cursor-pointer hover:bg-on-surface/5 active:scale-95 transition-transform"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <IconPhSun className="pointer-events-none size-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <IconRiMoonClearLine
          className="pointer-events-none absolute size-6 rotate-90 scale-0 transition-all
            dark:rotate-0 dark:scale-100"
        />
      </button>
      <DropdownMenu
        aria-label={t("themeMenu")}
        onAction={(key) => {
          const k = String(key);
          if (k === "light" || k === "dark" || k === "system") {
            setTheme(k);
          }
        }}
        classNames={{
          base: "bg-transparent",
        }}
        itemClasses={{
          base: "rounded-xl data-[hover=true]:bg-on-surface/10 px-4 py-2.5 transition-colors",
          title: "text-base font-medium",
          startContent: "text-on-surface-variant",
        }}
      >
        <DropdownItem
          key="light"
          startContent={<IconPhSun className="size-5" />}
        >
          {t("themeLight")}
        </DropdownItem>
        <DropdownItem
          key="dark"
          startContent={<IconRiMoonClearLine className="size-5" />}
        >
          {t("themeDark")}
        </DropdownItem>
        <DropdownItem
          key="system"
          startContent={<IconIcOutlineSettingsBrightness className="size-5" />}
        >
          {t("themeSystem")}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
