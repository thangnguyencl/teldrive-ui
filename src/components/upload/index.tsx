import { useQueryClient } from "@tanstack/react-query";
import { Listbox, ListboxItem } from "@tw-material/react";
import clsx from "clsx";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";

import IconParkOutlineCloseOne from "~icons/icon-park-outline/close-one";
import IconParkOutlineDownC from "~icons/icon-park-outline/down-c";

import { $api } from "@/utils/api";
import { filesize } from "@/utils/common";
import { useSession } from "@/utils/query-options";
import { FileUploadStatus, useFileUploadStore } from "@/utils/stores";
import { useSettingsStore } from "@/utils/stores/settings";
import { useSearch } from "@tanstack/react-router";
import type { UploadProps } from "./types";
import { t } from "@/i18n";
import { SafeButton } from "@/components/safe-button";
import { uploadFile } from "./upload-file";
import { UploadFileEntry } from "./upload-file-entry";

export const Upload = ({ queryKey }: UploadProps) => {
  const {
    fileIds,
    currentFile,
    collapse,
    fileDialogOpen,
    folderDialogOpen,
    actions,
    fileMap,
  } = useFileUploadStore(
    useShallow((state) => ({
      fileIds: state.filesIds,
      fileMap: state.fileMap,
      currentFile: state.fileMap[state.currentFileId],
      collapse: state.collapse,
      actions: state.actions,
      fileDialogOpen: state.fileDialogOpen,
      folderDialogOpen: state.folderDialogOpen,
    })),
  );

  const isDialogOpening = useRef(false);

  const uploadSummary = useMemo(() => {
    const topLevelIds = fileIds.filter((id) => {
      const file = fileMap[id];
      if (!file) return false;
      const isChildFile =
        file.parentFolderId && fileIds.includes(file.parentFolderId);
      return !isChildFile;
    });

    // Filter out cancelled, failed, and skipped files from progress calculations
    const validFileIds = fileIds.filter((id) => {
      const status = fileMap[id]?.status;
      return (
        status !== FileUploadStatus.CANCELLED &&
        status !== FileUploadStatus.FAILED &&
        status !== FileUploadStatus.SKIPPED
      );
    });

    const validTopLevelIds = topLevelIds.filter((id) => {
      const status = fileMap[id]?.status;
      return (
        status !== FileUploadStatus.CANCELLED &&
        status !== FileUploadStatus.FAILED &&
        status !== FileUploadStatus.SKIPPED
      );
    });

    const folders = validTopLevelIds.filter(
      (id) => fileMap[id]?.isFolder,
    ).length;
    const files = validTopLevelIds.filter(
      (id) => !fileMap[id]?.isFolder,
    ).length;

    const totalSize = validFileIds.reduce(
      (sum, id) => sum + (fileMap[id]?.file.size || 0),
      0,
    );
    const uploadedSize = validFileIds.reduce((sum, id) => {
      const file = fileMap[id];
      // For uploaded files, count as 100% progress
      const progress =
        file?.status === FileUploadStatus.UPLOADED ? 100 : file?.progress || 0;
      return sum + (progress / 100) * (file?.file.size || 0);
    }, 0);

    const totalProgress = totalSize > 0 ? (uploadedSize / totalSize) * 100 : 0;

    const uploadedCount = validTopLevelIds.filter(
      (id) => fileMap[id]?.status === FileUploadStatus.UPLOADED,
    ).length;
    const failedCount = validTopLevelIds.filter(
      (id) => fileMap[id]?.status === FileUploadStatus.FAILED,
    ).length;
    const allFinished =
      fileIds.length > 0 &&
      fileIds.every((id) => {
        const st = fileMap[id]?.status;
        return (
          st === FileUploadStatus.UPLOADED ||
          st === FileUploadStatus.SKIPPED ||
          st === FileUploadStatus.FAILED ||
          st === FileUploadStatus.CANCELLED
        );
      });

    return {
      folders,
      files,
      totalProgress,
      totalSize,
      uploadedSize,
      uploadedCount,
      failedCount,
      allFinished,
      totalCount: validTopLevelIds.length,
    };
  }, [fileIds, fileMap]);

  const topLevelFileIds = useMemo(() => {
    return fileIds.filter((id) => {
      const file = fileMap[id];
      if (!file) return false;
      const isChildFile =
        file.parentFolderId && fileIds.includes(file.parentFolderId);
      return !isChildFile;
    });
  }, [fileIds, fileMap]);

  const { settings } = useSettingsStore();

  const [session] = useSession();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const openFileSelector = useCallback(() => {
    if (!isDialogOpening.current) {
      isDialogOpening.current = true;
      fileInputRef?.current?.click();
      setTimeout(() => {
        isDialogOpening.current = false;
      }, 200);
    }
  }, []);

  const openFolderSelector = useCallback(() => {
    if (!isDialogOpening.current) {
      isDialogOpening.current = true;
      folderInputRef?.current?.click();
      setTimeout(() => {
        isDialogOpening.current = false;
      }, 200);
    }
  }, []);

  useEffect(() => {
    const handleFileSelect = () => {
      actions.setFileDialogOpen(false);
    };

    if (fileDialogOpen) {
      openFileSelector();
      fileInputRef.current?.addEventListener("change", handleFileSelect, {
        once: true,
      });
    }

    return () => {
      fileInputRef.current?.removeEventListener("change", handleFileSelect);
    };
  }, [fileDialogOpen, actions]);

  useEffect(() => {
    const handleFolderSelect = () => {
      actions.setFolderDialogOpen(false);
    };

    if (folderDialogOpen) {
      openFolderSelector();
      folderInputRef.current?.addEventListener("change", handleFolderSelect, {
        once: true,
      });
    }

    return () => {
      folderInputRef.current?.removeEventListener("change", handleFolderSelect);
    };
  }, [folderDialogOpen, actions]);

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      actions.handleSelection(event.target.files);
      event.target.value = "";
    },
    [actions],
  );

  const handleFolderChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      actions.handleSelection(event.target.files);
      event.target.value = "";
    },
    [actions],
  );

  const queryClient = useQueryClient();

  const creatFile = $api.useMutation("post", "/files", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
  const { path } = useSearch({ from: "/_authed/$view" });

  useEffect(() => {
    if (
      currentFile?.id &&
      currentFile?.status === FileUploadStatus.NOT_STARTED
    ) {
      if (currentFile.isFolder) {
        actions.setFileUploadStatus(currentFile.id, FileUploadStatus.UPLOADING);
        creatFile
          .mutateAsync({
            body: {
              name: currentFile.file.name,
              type: "folder",
              path: currentFile.relativePath
                ? `${path || "/"}/${currentFile.relativePath.split("/").slice(0, -1).join("/")}`
                : path || "/",
            },
          })
          .then(() => {
            actions.setFileUploadStatus(
              currentFile.id,
              FileUploadStatus.UPLOADED,
            );
            actions.startNextUpload();
          })
          .catch((err) => {
            if (
              err.message.includes("already exists") ||
              err.message.includes("exists")
            ) {
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.SKIPPED,
              );
            } else {
              actions.setError(currentFile.id, err.message);
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.FAILED,
              );
            }
          });
      } else {
        actions.setFileUploadStatus(currentFile.id, FileUploadStatus.UPLOADING);
        uploadFile(
          currentFile.file,
          currentFile.parentFolderId
            ? `${path || "/"}/${currentFile.relativePath?.split("/").slice(0, -1).join("/")}`
            : path || "/",
          Number(settings.splitFileSize),
          session?.userId as number,
          Number(settings.uploadConcurrency),
          Number(settings.uploadRetries),
          Number(settings.uploadRetryDelay),
          Boolean(settings.encryptFiles),
          Boolean(settings.randomChunking),
          currentFile.controller.signal,
          (progress) => actions.setProgress(currentFile.id, progress),
          (chunks) => actions.setChunksCompleted(currentFile.id, chunks),
          async (payload) => {
            await creatFile.mutateAsync({
              body: payload,
            });
            if (creatFile.isSuccess) {
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.UPLOADED,
              );
            }
          },
          currentFile.parentFolderId !== undefined, // Skip check for folder files
        )
          .then(() => {
            if (currentFile.status !== FileUploadStatus.SKIPPED) {
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.UPLOADED,
              );
            }
            actions.startNextUpload();
          })
          .catch((error) => {
            if (error.message.includes("already exists")) {
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.SKIPPED,
              );
            } else if (error.message.includes("aborted")) {
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.CANCELLED,
              );
            } else {
              actions.setError(
                currentFile.id,
                error instanceof Error ? error.message : t("uploadFailed"),
              );
              actions.setFileUploadStatus(
                currentFile.id,
                FileUploadStatus.FAILED,
              );
            }
          });
      }
    }
  }, [currentFile?.id, currentFile?.status]);

  return (
    <div className="fixed bottom-2 left-2 right-2 sm:left-auto sm:right-4 sm:bottom-4 z-[70] sm:max-w-sm sm:w-96">
      <input
        className="opacity-0 size-0 absolute"
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileChange}
      />
      <input
        className="opacity-0 size-0 absolute"
        ref={folderInputRef}
        type="file"
        {...({ webkitdirectory: "" } as any)}
        onChange={handleFolderChange}
      />
      {fileIds.length > 0 && (
        <div className="relative w-full shadow-2xl rounded-2xl overflow-hidden bg-surface-container-high border border-outline-variant/20">
          <div className="transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)]">
            <div
              className={clsx(
                "relative overflow-hidden transition-colors duration-300",
                collapse
                  ? "bg-surface-container-high"
                  : "bg-surface-container-highest",
              )}
            >
              <div className="h-[3px] w-full bg-primary/10 relative overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500 ease-[cubic-bezier(0.2,0,0,1)]"
                  style={{ width: `${uploadSummary.allFinished ? 100 : uploadSummary.totalProgress}%` }}
                />
              </div>
              <div className="flex items-center gap-2 px-3 py-2.5 justify-between">
                <div className="flex flex-1 min-w-0 flex-col">
                  <span className="text-label-large text-on-surface truncate">
                    {uploadSummary.allFinished
                      ? uploadSummary.failedCount > 0
                        ? `${t("uploadComplete")} (${uploadSummary.uploadedCount}/${uploadSummary.totalCount}, ${uploadSummary.failedCount} ${t("failed").toLowerCase()})`
                        : t("uploadComplete")
                      : t("uploading")}
                  </span>
                  {uploadSummary.totalSize > 0 && !uploadSummary.allFinished && (
                    <span className="text-label-small text-on-surface-variant truncate">
                      {filesize(uploadSummary.uploadedSize)} / {filesize(uploadSummary.totalSize)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <SafeButton
                    variant="text"
                    className="text-on-surface-variant !size-10 !min-w-10 !p-0"
                    isIconOnly
                    aria-label={collapse ? t("uploadExpand") : t("uploadCollapse")}
                    onClick={actions.toggleCollapse}
                  >
                    <IconParkOutlineDownC
                      className={clsx(
                        "size-5 transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                        collapse ? "rotate-180" : "rotate-0",
                      )}
                    />
                  </SafeButton>
                  <SafeButton
                    variant="text"
                    className={clsx(
                      "!size-10 !min-w-10 !p-0 hover:bg-error/10",
                      uploadSummary.allFinished ? "text-on-surface-variant" : "text-error",
                    )}
                    isIconOnly
                    aria-label={uploadSummary.allFinished ? t("uploadClose") : t("cancelUpload")}
                    onClick={() => {
                      if (uploadSummary.allFinished) {
                        actions.clearAll();
                      } else {
                        actions.cancelUpload();
                      }
                    }}
                  >
                    <IconParkOutlineCloseOne className="size-5" />
                  </SafeButton>
                </div>
              </div>
              {uploadSummary.allFinished && (
                <div className="px-3 pb-3 flex flex-col gap-2">
                  <p className="text-sm text-on-surface-variant">
                    {t("uploadSummaryDone")}: {uploadSummary.uploadedCount}/{uploadSummary.totalCount}
                    {uploadSummary.failedCount > 0
                      ? ` · ${t("uploadFailedCount")}: ${uploadSummary.failedCount}`
                      : ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <SafeButton
                      variant="filled"
                      className="flex-1 !min-h-10"
                      onClick={actions.clearAll}
                    >
                      {t("uploadOk")}
                    </SafeButton>
                  </div>
                </div>
              )}
            </div>
            <div
              className={clsx(
                "bg-surface-container-low overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                collapse
                  ? "opacity-0 scale-95 pointer-events-none h-0"
                  : "opacity-100 scale-100 pointer-events-auto max-h-[45vh] sm:max-h-96 overflow-y-auto",
                "scrollbar-thin scrollbar-thumb-outline-variant scrollbar-track-transparent",
              )}
            >
              <div className="px-2 py-2">
                <Listbox
                  aria-label={t("uploadFiles")}
                  isVirtualized={fileIds.length > 100}
                  className="select-none gap-1"
                >
                  {topLevelFileIds.map((id) => (
                    <ListboxItem
                      className="data-[hover=true]:bg-transparent px-0"
                      key={id}
                      textValue={id}
                    >
                      <UploadFileEntry
                        id={id}
                        chunkSize={Number(settings.splitFileSize)}
                        fileIds={fileIds}
                      />
                    </ListboxItem>
                  ))}
                </Listbox>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
