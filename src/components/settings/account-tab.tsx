import { memo, useCallback, useState } from "react";
import type { UserSession } from "@/types";
import { useQueryClient, useSuspenseQueries } from "@tanstack/react-query";
import {
  Textarea,
  RadioGroup,
  Radio,
  Input,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Modal,
  ModalContent,
} from "@tw-material/react";
import IcRoundContentCopy from "~icons/ic/round-content-copy";
import IcRoundRemoveCircleOutline from "~icons/ic/round-remove-circle-outline";
import clsx from "clsx";

import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";

import { copyDataToClipboard } from "@/utils/common";
import { scrollbarClasses } from "@/utils/classes";
import { $api } from "@/utils/api";
import { t } from "@/i18n";
import { SafeButton } from "@/components/safe-button";

import type { components } from "@/lib/api";
import { NetworkError } from "@/utils/fetch-throw";
import SyncIcon from "~icons/material-symbols/sync";
import DeleteIcon from "~icons/material-symbols/delete";
import AddIcon from "~icons/material-symbols/add-circle";
import MaterialSymbolsSmartToy from "~icons/material-symbols/smart-toy";
import MaterialSymbolsTv from "~icons/material-symbols/tv";
import IcRoundSecurity from "~icons/ic/round-security";
import MaterialSymbolsLink from "~icons/material-symbols/link";
import { TelegramReauthModal } from "@/components/modals/telegram-reauth";

const validateBots = (value?: string) => {
  if (value) {
    const regexPattern = /^\d{10}:[A-Za-z\d_-]{35}$/gm;
    return regexPattern.test(value) || t("invalidTokenFormat");
  }
  return false;
};

const formatDate = (date: string) => {
  const d = new Date(date);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const Session = memo(
  ({ appName, location, createdAt, valid, hash, current }: UserSession) => {
    const deleteSession = $api.useMutation("delete", "/users/sessions/{id}", {
      onSettled: () => {
        queryClient.invalidateQueries({
          queryKey: $api.queryOptions("get", "/users/sessions").queryKey,
        });
      },
    });
    const queryClient = useQueryClient();

    return (
      <div className="bg-surface-container rounded-2xl p-4 border border-outline-variant/30 transition-all duration-300 relative group">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className={clsx(
                "w-2 h-2 rounded-full",
                valid ? "bg-green-500" : "bg-red-500",
              )}
            />
            <p className="font-medium text-base">{appName || t("unknown")}</p>
            {current && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-medium">
                {t("current")}
              </span>
            )}
          </div>
          {(!current || !valid) && (
            <SafeButton
              isIconOnly
              variant="text"
              aria-label={t("delete")}
              className="text-on-surface-variant sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-opacity hover:text-error hover:bg-error/10"
              onClick={() =>
                deleteSession.mutateAsync({ params: { path: { id: hash } } })
              }
            >
              <DeleteIcon className="size-5" />
            </SafeButton>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span>{t("created")}</span>
            <span className="font-medium text-on-surface">•</span>
            <span className="font-medium text-on-surface">
              {formatDate(createdAt)}
            </span>
          </div>
          {location && (
            <div className="flex items-center gap-2 text-sm text-on-surface-variant">
              <span>{t("location")}</span>
              <span className="font-medium text-on-surface">•</span>
              <span className="font-medium text-on-surface">{location}</span>
            </div>
          )}
        </div>
      </div>
    );
  },
);

const ChannelCreateDialog = ({ handleClose }: { handleClose: () => void }) => {
  const queryClient = useQueryClient();
  const createChannel = $api.useMutation("post", "/users/channels", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get", "/users/channels"] });
      toast.success(t("channelAdded"));
    },
  });

  const [channel, setChannel] = useState("");

  const onCreate = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      e.preventDefault();
      createChannel
        .mutateAsync({
          body: {
            channelName: channel,
          },
        })
        .then(() => handleClose());
    },
    [channel],
  );

  return (
    <>
      <ModalHeader className="flex flex-col gap-1">{t("createChannel")}</ModalHeader>
      <ModalBody as="form" id="add-channel" onSubmit={onCreate}>
        <Input
          size="lg"
          variant="bordered"
          classNames={{
            inputWrapper: "border-primary border-large",
          }}
          placeholder={t("channelName")}
          autoFocus
          value={channel}
          onValueChange={setChannel}
        />
      </ModalBody>
      <ModalFooter>
        <SafeButton variant="text" onClick={handleClose}>
          {t("close")}
        </SafeButton>
        <SafeButton
          type="submit"
          form="add-channel"
          variant="filledTonal"
          disabled={createChannel.isPending || !channel}
          isLoading={createChannel.isPending}
        >
          {createChannel.isPending ? t("creating") : t("create")}
        </SafeButton>
      </ModalFooter>
    </>
  );
};

const BotRemoveDialog = ({
  handleClose,
  onRemove,
}: {
  handleClose: () => void;
  onRemove: () => void;
}) => {
  return (
    <>
      <ModalHeader className="flex flex-col gap-1">{t("removeAllBots")}</ModalHeader>
      <ModalBody>
        <p className="text-lg font-medium mt-2">
          {t("removeAllBotsConfirm")}
        </p>
        <p className="text-sm text-on-surface-variant mt-1">
          {t("actionCannotUndo")}
        </p>
      </ModalBody>
      <ModalFooter>
        <SafeButton variant="text" onClick={handleClose}>
          {t("cancel")}
        </SafeButton>
        <SafeButton
          variant="filledTonal"
          className="!bg-error-container !text-on-error-container hover:!bg-error-container/80"
          onClick={onRemove}
        >
          {t("removeAll")}
        </SafeButton>
      </ModalFooter>
    </>
  );
};

const ChannelDeleteDialog = ({
  channelId,
  handleClose,
}: {
  channelId: number;
  handleClose: () => void;
}) => {
  const queryClient = useQueryClient();

  const deleteChannel = $api.useMutation("delete", "/users/channels/{id}", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get", "/users/channels"] });
      toast.success(t("channelDeleted"));
    },
  });

  const onDelete = useCallback(() => {
    deleteChannel
      .mutateAsync({
        params: {
          path: {
            id: String(channelId),
          },
        },
      })
      .then(() => handleClose());
  }, [channelId]);
  return (
    <>
      <ModalHeader className="flex flex-col gap-1">{t("deleteChannel")}</ModalHeader>
      <ModalBody>
        <p className="text-lg font-medium mt-2">
          {t("deleteChannelConfirm")}
        </p>
      </ModalBody>
      <ModalFooter>
        <SafeButton variant="text" onClick={handleClose}>
          {t("no")}
        </SafeButton>
        <SafeButton
          variant="filledTonal"
          isLoading={deleteChannel.isPending}
          onClick={onDelete}
        >
          {t("yes")}
        </SafeButton>
      </ModalFooter>
    </>
  );
};

interface ChannelOperationProps {
  open: boolean;
  handleClose: () => void;
  operation: "add" | "delete";
  channelId: number;
}

interface BotOperationProps {
  open: boolean;
  handleClose: () => void;
  onRemove: () => void;
}

const BotOperationModal = memo(
  ({ open, handleClose, onRemove }: BotOperationProps) => {
    return (
      <Modal
        isOpen={open}
        size="md"
        classNames={{
          wrapper: "p-2 sm:p-4",
          base: "bg-surface w-full max-w-[calc(100vw-1rem)] shadow-none",
        }}
        placement="center"
        onClose={handleClose}
        hideCloseButton
      >
        <ModalContent>
          <BotRemoveDialog handleClose={handleClose} onRemove={onRemove} />
        </ModalContent>
      </Modal>
    );
  },
);

const ChannelOperationModal = memo(
  ({ open, handleClose, operation, channelId }: ChannelOperationProps) => {
    const renderOperation = () => {
      switch (operation) {
        case "add":
          return <ChannelCreateDialog handleClose={handleClose} />;
        case "delete":
          return (
            <ChannelDeleteDialog
              channelId={channelId}
              handleClose={handleClose}
            />
          );
        default:
          return null;
      }
    };
    return (
      <Modal
        isOpen={open}
        size="md"
        classNames={{
          wrapper: "p-2 sm:p-4",
          base: "bg-surface w-full max-w-[calc(100vw-1rem)] shadow-none",
        }}
        placement="center"
        onClose={handleClose}
        hideCloseButton
      >
        <ModalContent>{renderOperation}</ModalContent>
      </Modal>
    );
  },
);

export const AccountTab = memo(() => {
  const { control, handleSubmit } = useForm<{ tokens: string }>({
    defaultValues: { tokens: "" },
  });
  const [reauthOpen, setReauthOpen] = useState(false);

  const [{ data: userConfig }, { data: sessions }, { data: channelData }] =
    useSuspenseQueries({
      queries: [
        $api.queryOptions("get", "/users/config"),
        $api.queryOptions("get", "/users/sessions"),
        $api.queryOptions("get", "/users/channels"),
      ],
    });

  const removeBots = $api.useMutation("delete", "/users/bots", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get", "/users/config"] });
      toast.success(t("allBotsRemoved"));
      setBotOpen(false);
    },
    onError: () => {
      toast.error(t("failedRemoveBots"));
    },
  });

  const handleRemoveBots = useCallback(() => {
    removeBots.mutate({});
  }, []);

  const syncChannels = $api.useMutation("patch", "/users/channels/sync", {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get", "/users/channels"] });
      toast.success(t("channelsSynced"));
    },
    onError: async (error) => {
      if (error instanceof NetworkError) {
        const errorData =
          (await error.data?.json()) as components["schemas"]["Error"];
        toast.error(
          `${t("syncFailed")} ${errorData.message.split(":").slice(-1)[0]!.trim()}`,
        );
      } else {
        toast.error(t("syncFailed"));
      }
    },
  });

  const queryClient = useQueryClient();

  const copyTokens = useCallback(() => {
    if (userConfig && userConfig.bots.length > 0) {
      copyDataToClipboard(userConfig.bots).then(() => {
        toast.success(t("tokensCopied"));
      });
    }
  }, [userConfig?.bots]);

  const botAddition = $api.useMutation("post", "/users/bots", {
    onSuccess: () => {
      toast.success(t("botsAdded"));
      queryClient.invalidateQueries({ queryKey: ["get", "/users/config"] });
    },
    onError: async (error) => {
      if (error instanceof NetworkError) {
        const errorData =
          (await error.data?.json()) as components["schemas"]["Error"];
        toast.error(errorData.message.split(":").slice(-1)[0]!.trim());
      }
    },
  });

  const updateChannel = $api.useMutation("patch", "/users/channels", {
    onSuccess: () => {
      toast.success(t("defaultChannelUpdated"));
      queryClient.invalidateQueries({ queryKey: ["get", "/users/config"] });
    },
    onError: async (error) => {
      if (error instanceof NetworkError) {
        const errorData =
          (await error.data?.json()) as components["schemas"]["Error"];
        toast.error(
          `${t("failedUpdateDefaultChannel")} ${errorData.message.split(":").slice(-1)[0]!.trim()}`,
        );
      } else {
        toast.error(
          t("failedUpdateDefaultChannel"),
        );
      }
    },
  });

  const onSubmit = useCallback(
    async ({ tokens }: { tokens: string }) => {
      botAddition.mutateAsync({
        body: {
          bots: tokens.trim().split("\n"),
        },
      });
    },
    [botAddition],
  );

  const handleSetDefaultChannel = useCallback(
    (channelId: number) => {
      const channel = channelData?.find((c) => c.channelId === channelId);
      if (channel) {
        updateChannel.mutate({
          body: {
            channelId: channel.channelId,
            channelName: channel.channelName,
          },
        });
      }
    },
    [channelData, updateChannel],
  );

  const [botOpen, setBotOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const [channelOperation, setChannelOperation] = useState<"add" | "delete">(
    "add",
  );
  const [channelID, setChannelID] = useState(0);

  return (
    <div
      className={clsx(
        "flex flex-col gap-6 p-2 sm:p-4 w-full h-full overflow-y-auto",
        scrollbarClasses,
      )}
    >
      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="p-3 rounded-2xl bg-secondary-container">
            <MaterialSymbolsSmartToy className="size-6 text-on-secondary-container" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-semibold mb-1">{t("manageBots")}</h3>
            <p className="text-sm text-on-surface-variant">
              {t("manageBotsDesc")}
            </p>
          </div>
        </div>
        <div className="mt-6 space-y-4">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <Controller
              name="tokens"
              control={control}
              rules={{ required: true, validate: validateBots }}
              render={({ field, fieldState: { error } }) => (
                <Textarea
                  {...field}
                  disableAutosize
                  classNames={{
                    input: "h-32 min-h-[8rem]",
                    inputWrapper:
                      "bg-surface-container data-[hover=true]:bg-surface-container-high group-data-[focus=true]:bg-surface-container-high border-none transition-colors",
                  }}
                  placeholder={t("enterTokens")}
                  autoComplete="off"
                  errorMessage={error ? error.message : ""}
                  isInvalid={!!error}
                />
              )}
            />
            <SafeButton
              isLoading={botAddition.isPending}
              type="submit"
              variant="filled"
              className="w-full sm:w-auto sm:self-start px-6"
            >
              {t("addBots")}
            </SafeButton>
          </form>

          <div className="mt-8 pt-6 border-t border-outline-variant/30">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div>
                <p className="text-sm font-medium text-on-surface-variant">
                  {t("activeBots")}
                </p>
                <p className="text-3xl font-bold mt-1 text-primary">
                  {userConfig?.bots.length || 0}
                </p>
              </div>
              <BotOperationModal
                open={botOpen}
                handleClose={() => setBotOpen(false)}
                onRemove={handleRemoveBots}
              />
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <SafeButton
                  startContent={<IcRoundContentCopy className="size-4 shrink-0" />}
                  variant="filledTonal"
                  className="text-sm w-full sm:w-auto"
                  onClick={copyTokens}
                  disabled={userConfig?.bots.length === 0}
                >
                  {t("copyAll")}
                </SafeButton>
                <SafeButton
                  startContent={
                    <IcRoundRemoveCircleOutline className="size-4 shrink-0" />
                  }
                  variant="filledTonal"
                  className="text-sm w-full sm:w-auto !bg-error-container !text-on-error-container hover:!bg-error-container/80"
                  onClick={() => setBotOpen(true)}
                  disabled={userConfig?.bots.length === 0}
                >
                  {t("removeAll")}
                </SafeButton>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
          <div className="flex gap-4 items-start min-w-0 flex-1">
            <div className="p-3 rounded-2xl bg-secondary-container text-on-secondary-container shrink-0">
              <MaterialSymbolsTv className="size-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-semibold mb-1 break-words">{t("channels")}</h3>
              <p className="text-sm text-on-surface-variant break-words">
                {t("channelsDesc")}
              </p>
            </div>
          </div>
          <div className="flex gap-2 self-end sm:self-auto shrink-0 relative z-10">
            <SafeButton
              isIconOnly
              variant="text"
              className="text-on-surface-variant"
              aria-label={t("channels")}
              onClick={() => {
                setChannelOperation("add");
                setChannelOpen(true);
              }}
            >
              <AddIcon className="size-6" />
            </SafeButton>
            <SafeButton
              isIconOnly
              variant="text"
              className="text-on-surface-variant"
              aria-label={t("sync")}
              isLoading={syncChannels.isPending}
              onClick={() => syncChannels.mutate({})}
            >
              <SyncIcon className="size-6" />
            </SafeButton>
          </div>
        </div>
        <ChannelOperationModal
          open={channelOpen}
          handleClose={() => setChannelOpen(false)}
          operation={channelOperation}
          channelId={channelID}
        />

        <div>
          {channelData && channelData.length > 0 ? (
            <RadioGroup
              aria-label={t("selectDefaultChannel")}
              value={userConfig.channelId?.toString() || ""}
              onValueChange={(value) => handleSetDefaultChannel(Number(value))}
              classNames={{ wrapper: "gap-3 max-h-80 overflow-y-auto pr-2" }}
            >
              {channelData.map((channel) => (
                <div
                  key={channel.channelId}
                  className="flex justify-between items-center gap-2 p-2 sm:p-4 rounded-2xl bg-surface-container hover:bg-surface-container-high transition-colors border border-transparent hover:border-outline-variant/30 active:bg-surface-container-highest"
                >
                  <div className="flex-1 min-w-0 flex items-start gap-1 pl-2">
                    <Radio
                      value={channel.channelId!.toString()}
                      classNames={{
                        wrapper: "min-h-11 items-center m-0",
                        label: "text-base font-semibold break-words",
                      }}
                    >
                      {channel.channelName}
                    </Radio>
                  </div>
                  <SafeButton
                    isIconOnly
                    variant="text"
                    aria-label={t("delete")}
                    className="text-on-surface-variant hover:text-error hover:bg-error/10 shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setChannelOperation("delete");
                      setChannelID(channel.channelId!);
                      setChannelOpen(true);
                    }}
                  >
                    <DeleteIcon className="size-5" />
                  </SafeButton>
                </div>
              ))}
            </RadioGroup>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center bg-surface-container/50 rounded-2xl border-2 border-dashed border-outline-variant/30">
              <p className="text-sm text-on-surface-variant max-w-xs">
                {t("noChannels")}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-surface-container-low rounded-3xl p-4 sm:p-6 border border-outline-variant/50">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 mb-6">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <div className="p-3 rounded-2xl bg-secondary-container text-on-secondary-container shrink-0">
              <IcRoundSecurity className="size-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-semibold mb-1 break-words">{t("activeSessions")}</h3>
              <p className="text-sm text-on-surface-variant break-words">
                {t("activeSessionsDesc")}
              </p>
            </div>
          </div>
          <SafeButton
            variant="filledTonal"
            className="w-full sm:w-auto shrink-0 relative z-10"
            startContent={<MaterialSymbolsLink className="size-5 shrink-0" />}
            onClick={() => setReauthOpen(true)}
          >
            {t("reauthButton")}
          </SafeButton>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          {sessions?.map((session) => (
            <Session key={session.hash ?? session.sessionId} {...(session as UserSession & { sessionId?: string })} />
          ))}
        </div>
      </div>
      <TelegramReauthModal
        open={reauthOpen}
        onOpenChange={setReauthOpen}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["get", "/users/sessions"] });
        }}
      />
    </div>
  );
});
