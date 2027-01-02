import { memo, useCallback, useEffect, useState } from "react";
import { Radio, RadioGroup } from "@tw-material/react";
import { SafeButton } from "@/components/safe-button";
import clsx from "clsx";
import debounce from "lodash.debounce";

import { ColorPickerMenu } from "@/components/menus/color-picker";
import { defaultColorScheme, useTheme } from "@/components/theme-provider";
import { scrollbarClasses } from "@/utils/classes";
import { t } from "@/i18n";

import IcOutlinePalette from "~icons/ic/outline-palette";
import IcOutlineLightMode from "~icons/ic/outline-light-mode";
import IcOutlineDarkMode from "~icons/ic/outline-dark-mode";
import IcOutlineSettingsBrightness from "~icons/ic/outline-settings-brightness";
import IcBaselineRestartAlt from "~icons/ic/baseline-restart-alt";

const swatches = [
  "#ff8a80",
  "#ff80ab",
  "#ea80fc",
  "#b388ff",
  "#8c9eff",
  "#82b1ff",
  "#80d8ff",
  "#84ffff",
  "#a7ffeb",
  "#b9f6ca",
  "#ccff90",
  "#f4ff81",
  "#ffff8d",
  "#ffe57f",
  "#ffd180",
  "#ff9e80",
  "#d7ccc8",
  "#f5f5f5",
  "#cfd8dc",
];

export const AppearanceTab = memo(() => {
  const { colorScheme, setColorScheme, theme, setTheme } = useTheme();

  // Local state for the color picker to be snappy
  const [localColor, setLocalColor] = useState(colorScheme.color);

  // Sync local color with global state when global state changes (e.g. on reset)
  useEffect(() => {
    setLocalColor(colorScheme.color);
  }, [colorScheme.color]);

  // Debounced global state update for the color picker
  const debouncedSetColorScheme = useCallback(
    debounce((color: string) => {
      setColorScheme({ color });
    }, 200),
    [setColorScheme],
  );

  const handleColorChange = useCallback(
    (newColor: string) => {
      setLocalColor(newColor);
      debouncedSetColorScheme(newColor);
    },
    [debouncedSetColorScheme],
  );

  const handleSwatchClick = useCallback(
    (newColor: string) => {
      setLocalColor(newColor);
      setColorScheme({ color: newColor });
    },
    [setColorScheme],
  );

  const handleReset = useCallback(() => {
    setColorScheme(defaultColorScheme);
  }, [setColorScheme]);

  return (
    <div className={clsx("flex flex-col gap-6 p-2 sm:p-4 h-full overflow-y-auto", scrollbarClasses)}>
      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50 flex flex-col gap-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="p-3 rounded-2xl bg-secondary-container">
            <IcOutlineSettingsBrightness className="size-6 text-on-secondary-container" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold mb-1">Theme Mode</h3>
            <p className="text-sm text-on-surface-variant">{t("themeModeDesc")}</p>
          </div>
        </div>

        <RadioGroup
          value={theme}
          onValueChange={(v) => setTheme(v as any)}
          classNames={{ wrapper: "grid grid-cols-1 md:grid-cols-3 gap-4" }}
        >
          <div
            className={clsx(
              "flex items-center gap-4 p-4 min-h-14 rounded-2xl cursor-pointer touch-manipulation transition-colors border-2 active:scale-[0.99]",
              theme === "light"
                ? "bg-secondary-container border-secondary text-on-secondary-container"
                : "bg-surface-container border-transparent hover:bg-surface-container-high",
            )}
            onClick={() => setTheme("light")}
          >
            <Radio value="light" classNames={{ wrapper: "hidden" }} />
            <IcOutlineLightMode className="size-6" />
            <span className="font-medium">{t("themeLight")}</span>
          </div>

          <div
            className={clsx(
              "flex items-center gap-4 p-4 min-h-14 rounded-2xl cursor-pointer touch-manipulation transition-colors border-2 active:scale-[0.99]",
              theme === "dark"
                ? "bg-secondary-container border-secondary text-on-secondary-container"
                : "bg-surface-container border-transparent hover:bg-surface-container-high",
            )}
            onClick={() => setTheme("dark")}
          >
            <Radio value="dark" classNames={{ wrapper: "hidden" }} />
            <IcOutlineDarkMode className="size-6" />
            <span className="font-medium">{t("themeDark")}</span>
          </div>

          <div
            className={clsx(
              "flex items-center gap-4 p-4 min-h-14 rounded-2xl cursor-pointer touch-manipulation transition-colors border-2 active:scale-[0.99]",
              theme === "system"
                ? "bg-secondary-container border-secondary text-on-secondary-container"
                : "bg-surface-container border-transparent hover:bg-surface-container-high",
            )}
            onClick={() => setTheme("system")}
          >
            <Radio value="system" classNames={{ wrapper: "hidden" }} />
            <IcOutlineSettingsBrightness className="size-6" />
            <span className="font-medium">{t("themeSystem")}</span>
          </div>
        </RadioGroup>
      </div>

      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50 flex flex-col gap-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="p-3 rounded-2xl bg-secondary-container">
            <IcOutlinePalette className="size-6 text-on-secondary-container" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-semibold">{t("primaryColor")}</h3>
              <SafeButton
                variant="text"
                className="text-on-surface-variant hover:text-on-surface !min-h-10 !px-3 shrink-0"
                startContent={<IcBaselineRestartAlt className="size-4" />}
                onClick={handleReset}
              >
                {t("reset")}
              </SafeButton>
            </div>
            <p className="text-sm text-on-surface-variant">
              {t("primaryColorDesc")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center pl-1">
          {swatches.map((swatchColor) => (
            <button
              type="button"
              key={swatchColor}
              style={{ backgroundColor: swatchColor }}
              onClick={() => handleSwatchClick(swatchColor)}
              className={clsx(
                "size-11 rounded-full transition-all duration-200 border-4 touch-manipulation cursor-pointer",
                localColor === swatchColor
                  ? "border-on-surface scale-110 shadow-lg"
                  : "border-transparent hover:scale-105",
              )}
              title={swatchColor}
            />
          ))}
          <ColorPickerMenu color={localColor} setColor={handleColorChange} />
        </div>
      </div>
    </div>
  );
});
