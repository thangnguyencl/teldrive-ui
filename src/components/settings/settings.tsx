import { memo } from "react";
import { getRouteApi, Link, Outlet } from "@tanstack/react-router";
import CodiconAccount from "~icons/codicon/account";
import CodiconSettings from "~icons/codicon/settings";
import FluentDarkTheme20Filled from "~icons/fluent/dark-theme-20-filled";
import IcOutlineInfo from "~icons/ic/outline-info";
import IcBaselineBackup from "~icons/ic/baseline-backup";
import clsx from "clsx";

import { t } from "@/i18n";
import { motion } from "framer-motion";

const Tabs = [
  {
    id: "general",
    icon: CodiconSettings,
  },
  {
    id: "appearance",
    icon: FluentDarkTheme20Filled,
  },
  {
    id: "account",
    icon: CodiconAccount,
  },
  {
    id: "info",
    icon: IcOutlineInfo,
  },
  {
    id: "backup",
    icon: IcBaselineBackup,
  },
];

const fileRoute = getRouteApi("/_authed/settings/$tabId");

export const Settings = memo(() => {
  const params = fileRoute.useParams();

  return (
    <div className="bg-surface container size-full rounded-xl flex flex-col md:flex-row max-w-5xl gap-4 md:gap-6 p-2 sm:p-4">
      <div className="flex flex-col gap-4 w-full md:w-1/4">
        <h1 className="text-2xl font-semibold pt-2 px-2">{t("settingsTitle")}</h1>
        <nav className="flex flex-row md:flex-col gap-1 overflow-x-auto no-scrollbar scroll-smooth [-webkit-overflow-scrolling:touch] pb-1 -mx-1 px-1">
          {Tabs.map((tab) => (
            <div key={tab.id} className="relative w-auto md:w-full shrink-0">
              <Link
                to="/settings/$tabId"
                data-selected={params.tabId === tab.id}
                replace
                params={{ tabId: tab.id }}
                className={clsx(
                  "relative z-10 flex h-12 md:h-14 w-full items-center justify-center md:justify-start gap-1 md:gap-2 !px-3 sm:!px-4",
                  "rounded-full text-on-surface-variant whitespace-nowrap touch-manipulation cursor-pointer select-none",
                  "transition-colors hover:text-on-surface",
                  "data-[selected=true]:text-on-surface",
                )}
              >
                <tab.icon
                  className={clsx(
                    "text-xl shrink-0 transition-transform",
                    params.tabId === tab.id && "scale-110",
                  )}
                />
                <span className="capitalize text-xs md:text-base whitespace-nowrap">
                  {tab.id === "general"
                    ? t("tabGeneral")
                    : tab.id === "appearance"
                      ? t("tabAppearance")
                      : tab.id === "account"
                        ? t("tabAccount")
                        : tab.id === "backup"
                          ? t("tabBackup")
                          : t("tabInfo")}
                </span>
              </Link>
              {params.tabId === tab.id && (
                <motion.span
                  className="pointer-events-none absolute rounded-full inset-x-1 bottom-0 h-1 md:inset-y-2 md:left-0 md:right-0 md:h-auto z-0 bg-secondary-container text-on-secondary-container"
                  layoutId="pill"
                  transition={{
                    type: "spring",
                    bounce: 0.1,
                    duration: 0.4,
                  }}
                />
              )}
            </div>
          ))}
        </nav>
      </div>
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  );
});
