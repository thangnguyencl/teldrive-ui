import { memo, type SVGProps } from "react";
import IconBasilGoogleDriveOutline from "~icons/basil/google-drive-outline";
import IconIcOutlineSdStorage from "~icons/ic/outline-sd-storage";
import IconMdiRecent from "~icons/mdi/recent";
import ShareIcon from "~icons/fluent/share-24-regular";
import clsx from "clsx";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation, useParams } from "@tanstack/react-router";

import { Link } from "@tanstack/react-router";
import { t } from "@/i18n";

export const categories = [
  { id: "my-drive", name: t("navMyDrive"), icon: IconBasilGoogleDriveOutline },
  { id: "recent", name: t("navRecent"), icon: IconMdiRecent },
  { id: "shared", name: t("navShared"), icon: ShareIcon },
  { id: "storage", name: t("navStorage"), icon: IconIcOutlineSdStorage },
] as const;

interface SidNavItemProps {
  id: (typeof categories)[number]["id"];
  icon: (props: SVGProps<SVGSVGElement>) => React.ReactNode;
  name: string;
}

const SidNavItem = memo(({ id, icon: Icon, name }: SidNavItemProps) => {
  const params = useParams({ strict: false }) as { view?: string };
  const location = useLocation();

  const isActive =
    id === "storage" ? location.pathname === "/storage" : params.view === id;

  return (
    <li className="flex flex-col gap-0.5 w-16 shrink-0 items-center">
      <Link
        to={id === "storage" ? "/storage" : "/$view"}
        params={{ view: id }}
        search={id === "my-drive" ? { path: "/" } : {}}
        preload="intent"
        aria-label={name}
        className={clsx(
          "relative flex items-center justify-center h-9 w-full max-w-16 rounded-3xl px-0 mx-auto touch-manipulation cursor-pointer",
          "text-on-surface-variant active:scale-95 transition-transform",
          isActive && "text-on-secondary-container",
        )}
      >
        <AnimatePresence>
          {isActive && (
            <motion.div
              layoutId="nav-indicator"
              className="absolute inset-0 bg-secondary-container rounded-3xl -z-10 pointer-events-none"
              initial={false}
              transition={{
                type: "spring",
                stiffness: 300,
                damping: 30,
              }}
            />
          )}
        </AnimatePresence>
        <motion.div
          animate={{
            scale: isActive ? 1.1 : 1,
          }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 17,
          }}
          className="flex items-center justify-center relative z-10 pointer-events-none"
        >
          <Icon className="size-6" />
        </motion.div>
      </Link>
      <p
        className={clsx(
          "text-[10px] md:text-label-small leading-tight whitespace-nowrap text-center w-full px-0.5 transition-colors duration-200",
          isActive ? "text-on-surface font-medium" : "text-on-surface-variant",
        )}
      >
        {name}
      </p>
    </li>
  );
});

export const SideNav = memo(() => {
  return (
    <aside
      className={clsx(
        "w-full md:w-20 md:pt-20 pt-0 h-[60px] md:h-full shrink-0 border-t md:border-t-0 border-outline-variant/30 md:border-transparent transition-colors duration-300",
      )}
    >
      <ul
        className="size-full flex flex-row justify-around md:justify-normal md:flex-col
        items-center list-none gap-1 sm:gap-2 md:gap-4 overflow-visible md:overflow-hidden py-1.5 md:py-0 px-1"
      >
        {categories.map((item) => (
          <SidNavItem key={item.id} {...item} />
        ))}
      </ul>
    </aside>
  );
});
