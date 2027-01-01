import { t } from "@/i18n";

export type FieldType =
  | "text"
  | "number"
  | "email"
  | "url"
  | "select"
  | "switch"
  | "textarea";

type SettingKeys =
  | "uploadConcurrency"
  | "uploadRetries"
  | "uploadRetryDelay"
  | "randomChunking"
  | "resizerHost"
  | "pageSize"
  | "splitFileSize"
  | "encryptFiles"
  | "rcloneProxy";

type SettingValue = string | number | boolean;

export interface SettingFieldConfig<T> {
  key: SettingKeys;
  type: FieldType;
  label: string;
  description: string;
  placeholder?: string;
  defaultValue?: T;
  options?: Array<{ value: T; label: string }>;
  validation?: {
    pattern?: RegExp;
    custom?: (value: SettingValue) => string | true;
  };
  category: "upload" | "display" | "security" | "other";
}

const splitFileSizes = [
  { value: 100 * 1024 * 1024, label: "100MB" },
  { value: 500 * 1024 * 1024, label: "500MB" },
  { value: 1000 * 1024 * 1024, label: "1GB" },
  { value: 2 * 1000 * 1024 * 1024, label: "2GB" },
];

export const generalSettingsConfig: SettingFieldConfig<SettingValue>[] = [
  {
    key: "uploadConcurrency",
    type: "number",
    label: t("fieldUploadConcurrency"),
    description: t("fieldUploadConcurrencyDesc"),
    defaultValue: 4,
    category: "upload",
  },
  {
    key: "uploadRetries",
    type: "number",
    label: t("fieldUploadRetries"),
    description: t("fieldUploadRetriesDesc"),
    defaultValue: 3,
    category: "upload",
  },
  {
    key: "uploadRetryDelay",
    type: "number",
    label: t("fieldUploadRetryDelay"),
    description: t("fieldUploadRetryDelayDesc"),
    defaultValue: 1000,
    category: "upload",
  },
  {
    key: "resizerHost",
    type: "url",
    label: t("fieldResizerHost"),
    description: t("fieldResizerHostDesc"),
    placeholder: "https://resizer.example.com",
    category: "other",
  },
  {
    key: "pageSize",
    type: "number",
    label: t("fieldPageSize"),
    description: t("fieldPageSizeDesc"),
    defaultValue: 500,
    category: "display",
  },
  {
    key: "splitFileSize",
    type: "select",
    label: t("fieldSplitFileSize"),
    description: t("fieldSplitFileSizeDesc"),
    options: splitFileSizes,
    defaultValue: splitFileSizes[1].value,
    category: "upload",
  },
  {
    key: "encryptFiles",
    type: "switch",
    label: t("fieldEncryptFiles"),
    description: t("fieldEncryptFilesDesc"),
    defaultValue: false,
    category: "upload",
  },
  {
    key: "randomChunking",
    type: "switch",
    label: t("fieldRandomChunking"),
    description: t("fieldRandomChunkingDesc"),
    defaultValue: true,
    category: "upload",
  },
  {
    key: "rcloneProxy",
    type: "url",
    label: t("fieldRcloneProxy"),
    description: t("fieldRcloneProxyDesc"),
    placeholder: "http://localhost:8080",
    category: "other",
  },
];

type LiteralToPrimitive<T> = T extends boolean
  ? boolean
  : T extends number
    ? number
    : T extends string
      ? string
      : T;

export type Settings = {
  [P in (typeof generalSettingsConfig)[number] as P["key"]]: LiteralToPrimitive<
    P["defaultValue"]
  >;
};

export function getSettingsValues(): Settings {
  const settings = {} as any;
  for (const item of generalSettingsConfig) {
    if (item.defaultValue !== undefined) {
      settings[item.key] = item.defaultValue;
    } else {
      switch (item.type) {
        case "number":
          settings[item.key] = 0;
          break;
        case "switch":
          settings[item.key] = false;
          break;
        default:
          settings[item.key] = "";
      }
    }
  }
  return settings;
}

export const categoryConfig = {
  upload: {
    title: t("settingsUploads"),
    description: t("settingsUploadsDesc"),
  },
  display: {
    title: t("settingsDisplay"),
    description: t("settingsDisplayDesc"),
  },
  security: {
    title: t("settingsSecurity"),
    description: t("settingsSecurityDesc"),
  },
  other: {
    title: t("settingsOther"),
    description: t("settingsOtherDesc"),
  },
} as const;
