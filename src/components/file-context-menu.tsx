import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  type FileAction,
  FbIcon,
  reduxActions,
  selectContextMenuConfig,
  selectContextMenuItems,
  selectContextMenuMounted,
  selectFileActionData,
  selectFileActionMap,
  selectSelectedFilesForAction,
  thunkRequestFileAction,
} from "@tw-material/file-browser";
import clsx from "clsx";

import { fbMessages } from "@/i18n/file-browser";
import { t } from "@/i18n";

/**
 * AppFileContextMenu replaces @tw-material/file-browser's FileContextMenu.
 *
 * The stock component renders the mobile bottom sheet with vaul at an
 * auto z-index and uses `Box onPress` (react-aria usePress) for every item —
 * on Android the bottom navigation overlaps the last item and taps on items
 * can be lost. This version renders:
 *  - mobile (< 640px): a fixed bottom sheet above everything (z-[100]) with
 *    env(safe-area-inset-bottom) padding so the bottom nav never covers it;
 *  - desktop: a fixed popup at the cursor position.
 * Items are native <button onClick> (see SafeButton) for reliable touch.
 */
type MenuEntry = string | { name: string; fileActionIds: string[] };

function localizedActionName(action: FileAction | undefined | null, fileActionId: string): string {
  // Custom actions defined in use-file-action.ts have localized `button.name`
  // already; built-in actions have a string `button.name` that maps to
  // "Fb.actions.<id>.button.name" in fbMessages.
  const rawName = action?.button?.name;
  if (typeof rawName === "string" && rawName) {
    const i18nId = `Fb.actions.${fileActionId}.button.name`;
    return fbMessages[i18nId] ?? rawName;
  }
  return fileActionId;
}

function actionIcon(action: FileAction | undefined | null): any {
  return action?.button?.icon;
}

const MenuItem = memo(function MenuItem({
  fileActionId,
  mobile,
  onSelected,
}: {
  fileActionId: string;
  mobile: boolean;
  onSelected: () => void;
}) {
  const dispatch = useDispatch();
  const action = useSelector(selectFileActionData(fileActionId)) as FileAction | undefined;
  const selectedFiles = useSelector(selectSelectedFilesForAction(fileActionId)) as unknown[] | undefined;
  const actionMap = useSelector(selectFileActionMap) as Record<string, FileAction> | undefined;

  const hidden = useMemo(() => {
    if (!action) return true;
    const visibility = action.customVisibility?.();
    // 0 = Hidden, 1 = Disabled (CustomVisibilityState enum)
    if (visibility === 0) return true;
    return false;
  }, [action]);

  const disabled = useMemo(() => {
    if (!action) return true;
    if (action.requiresSelection && (selectedFiles?.length ?? 0) === 0) return true;
    if (action.customVisibility?.() === 1) return true;
    return false;
  }, [action, selectedFiles]);

  const label = useMemo(() => localizedActionName(action, fileActionId), [action, fileActionId]);
  const hotkey = action?.hotkeys?.[0];

  const onClick = useCallback(() => {
    if (disabled || !action || !actionMap?.[action.id]) {
      // still trigger if unregistered? the package warns; better no-op
      return;
    }
    // dispatch returns thunk result; cast to any because store is untyped here
    dispatch(thunkRequestFileAction(action, void 0) as any);
    onSelected();
  }, [action, actionMap, disabled, dispatch, onSelected]);

  if (hidden) return null;

  return (
    <SafeMenuItemButton mobile={mobile} disabled={disabled} onClick={onClick} label={label}>
      <span className="flex items-center gap-3 flex-1 min-w-0 text-left">
        {actionIcon(action) && (
          <FbIcon icon={actionIcon(action)} className="size-5 shrink-0 text-on-surface-variant" />
        )}
        <span className="flex-1 min-w-0 truncate text-label-large text-on-surface">{label}</span>
      </span>
      {!mobile && hotkey && (
        <span className="text-xs text-on-surface-variant capitalize ml-4 shrink-0">{hotkey}</span>
      )}
    </SafeMenuItemButton>
  );
});

function SafeMenuItemButton({
  children,
  onClick,
  disabled,
  mobile,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
  mobile: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        if (disabled) return;
        onClick();
      }}
      className={clsx(
        "w-full flex items-center justify-between text-left rounded-xl touch-manipulation select-none cursor-pointer",
        "transition-colors active:bg-on-surface/10 disabled:opacity-40 disabled:pointer-events-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        mobile ? "min-h-12 px-3 py-2.5" : "min-h-9 px-3 py-1.5 hover:bg-on-surface/5",
      )}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {children}
    </button>
  );
}

export const AppFileContextMenu = memo(() => {
  const dispatch = useDispatch();
  const mounted = useSelector(selectContextMenuMounted);
  const config = useSelector(selectContextMenuConfig) as { mouseX: number; mouseY: number } | null;
  const contextMenuItems = useSelector(selectContextMenuItems) as MenuEntry[];

  // same breakpoint the stock component uses for the drawer
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    dispatch(reduxActions.setContextMenuMounted(true));
    return () => {
      dispatch(reduxActions.setContextMenuMounted(false));
    };
  }, [dispatch]);

  const hide = useCallback(() => {
    dispatch(reduxActions.hideContextMenu() as any);
  }, [dispatch]);

  // close on Android back button / Escape
  useEffect(() => {
    if (!config) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", hide);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", hide);
    };
  }, [config, hide]);

  // flatten items
  const flatItems = useMemo(() => {
    const out: { id: string; key: string }[] = [];
    if (!Array.isArray(contextMenuItems)) return out;
    for (let i = 0; i < contextMenuItems.length; i++) {
      const item = contextMenuItems[i];
      if (typeof item === "string") {
        out.push({ id: item, key: `cm-${item}` });
      } else if (item && Array.isArray(item.fileActionIds)) {
        for (const id of item.fileActionIds) {
          out.push({ id, key: `cm-${item.name}-${id}` });
        }
      }
    }
    return out;
  }, [contextMenuItems]);

  if (!mounted || !config) return null;

  if (isMobile) {
    return (
      <div className="fixed inset-0 z-[100]" role="presentation">
        {/* backdrop */}
        <div
          className="absolute inset-0 bg-black/40"
          onClick={(e) => {
            e.stopPropagation();
            hide();
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
        <div
          role="menu"
          aria-label={t("contextMenu")}
          className={clsx(
            "absolute left-0 right-0 bottom-0 z-[101] flex flex-col rounded-t-2xl",
            "bg-surface-container-low border-t border-outline-variant/30 shadow-2xl",
            "max-h-[80dvh]",
          )}
          style={{
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 0.5rem)",
            paddingTop: "0.5rem",
          }}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-on-surface-variant/50 mb-2" />
          <div className="flex flex-col gap-0.5 overflow-y-auto px-2 pb-2">
            {flatItems.map((item) => (
              <MenuItem
                key={item.key}
                fileActionId={item.id}
                mobile
                onSelected={hide}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // desktop: fixed popup near cursor, clamped to viewport
  const menuWidth = 240;
  const left = Math.max(8, Math.min(config.mouseX, window.innerWidth - menuWidth - 8));
  const top = Math.max(8, Math.min(config.mouseY, window.innerHeight - 320));
  return (
    <div className="fixed inset-0 z-[100]" role="presentation">
      <div
        className="absolute inset-0"
        onClick={(e) => {
          e.stopPropagation();
          hide();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          hide();
        }}
      />
      <div
        role="menu"
        aria-label={t("contextMenu")}
        style={{ left, top, width: menuWidth }}
        className="fixed z-[101] flex flex-col gap-0.5 rounded-xl bg-surface-container-low border border-outline-variant/30 shadow-xl p-1 max-h-[min(70dvh,480px)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {flatItems.map((item) => (
          <MenuItem key={item.key} fileActionId={item.id} mobile={false} onSelected={hide} />
        ))}
      </div>
    </div>
  );
});
