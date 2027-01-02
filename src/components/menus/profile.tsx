import { useNavigate } from "@tanstack/react-router";
import { Avatar, Dropdown, DropdownItem, DropdownMenu } from "@tw-material/react";
import IconBaselineLogout from "~icons/ic/baseline-logout";
import IconOutlineSettings from "~icons/ic/outline-settings";

import { useSession } from "@/utils/query-options";
import { $api } from "@/utils/api";
import { t } from "@/i18n";
import { useCallback, useRef, useState } from "react";

export function ProfileDropDown() {
  const [session] = useSession();

  const signOut = $api.useMutation("post", "/auth/logout");

  const navigate = useNavigate();

  const onSignOut = useCallback(() => {
    signOut.mutateAsync({}).then(() => {
      window.location.replace(new URL("/login", window.location.origin));
    });
  }, [signOut]);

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
        aria-label={t("profileMenu")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center rounded-full size-11 min-w-11 touch-manipulation cursor-pointer active:scale-95 transition-transform"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        <Avatar
          size="sm"
          showFallback
          className="outline-none pointer-events-none hover:ring-4 ring-on-surface/5 transition-all"
          src={"/api/users/profile/profile.jpeg"}
        />
      </button>
      <DropdownMenu
        aria-label={t("profileMenu")}
        onAction={(key) => {
          if (String(key) === "settings") {
            navigate({ to: "/settings/$tabId", params: { tabId: "general" } });
          } else if (String(key) === "logout") {
            onSignOut();
          }
        }}
        classNames={{
          base: "bg-transparent",
        }}
        itemClasses={{
          base: "rounded-xl data-[hover=true]:bg-on-surface/10 px-4 py-2.5 transition-colors",
          title: "text-base font-medium",
          startContent: "text-on-surface-variant",
          endContent: "text-on-surface-variant",
        }}
      >
        <DropdownItem
          key="profile"
          className="pointer-events-none mb-1 data-[hover=true]:bg-transparent"
        >
          <div className="flex flex-col">
            <p className="text-xs text-on-surface-variant">{t("loggedInAs")}</p>
            <p className="font-bold text-on-surface">{session?.userName}</p>
          </div>
        </DropdownItem>

        <DropdownItem
          key="settings"
          endContent={<IconOutlineSettings className="size-5" />}
        >
          {t("settings")}
        </DropdownItem>
        <DropdownItem
          key="logout"
          className="text-error data-[hover=true]:bg-error/10 data-[hover=true]:text-error"
          endContent={<IconBaselineLogout className="size-5" />}
        >
          {t("logout")}
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  );
}
