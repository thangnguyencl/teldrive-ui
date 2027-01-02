import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { Input, Spinner } from "@tw-material/react";
import { AsYouType, getPhoneCode, type CountryCode } from "libphonenumber-js";
import meta from "libphonenumber-js/metadata.min.json";
import { Controller, useForm } from "react-hook-form";
import toast from "react-hot-toast";

import QrCode from "@/components/qr-code";
import { TelegramIcon } from "@/components/telegram-icon";
import { SafeButton } from "@/components/safe-button";

import { PhoneNoPicker } from "./menus/phone-picker";
import { getCountryCode } from "@/utils/common";
import { $api } from "@/utils/api";
import { t, translateServerMessage } from "@/i18n";

const getKeys = Object.keys as <T>(object: T) => (keyof T)[];

export const displayNames = new Intl.DisplayNames(["en"], { type: "region" });

function sortISOCodes(countryCodes: CountryCode[]) {
  return [...countryCodes].sort((countryCodeA, countryCodeB) => {
    const countryA = displayNames.of(countryCodeA) as string;
    const countryB = displayNames.of(countryCodeB) as string;

    return countryA.localeCompare(countryB);
  });
}

export const isoCodes = sortISOCodes(getKeys(meta.countries))
  .filter((x) => x !== "TA" && x !== "AC")
  .map((code) => ({
    code,
    country: displayNames.of(code) as string,
    value: `+${getPhoneCode(code)}`,
  }));

export const isoCodeMap = isoCodes.reduce(
  (acc, value) => {
    acc[value.code] = value;
    return acc;
  },
  {} as Record<CountryCode, (typeof isoCodes)[0]>,
);

function getTypedNumber(value: string, defaultCountryCode = "IN") {
  if (value) {
    const phone = new AsYouType(defaultCountryCode as CountryCode);
    phone.input(value);
    return phone
      .getNumber()
      ?.formatInternational()
      .replace(isoCodeMap[defaultCountryCode].value, "");
  }
  return value;
}

export type FormState = {
  otpCodeHash?: string;
  otpCode: string;
  phoneNumber: string;
  phoneCode: CountryCode;
  password?: string;
};

type LoginType = "qr" | "phone";

type AuthAttemptSnapshot = {
  id: string;
  state: string;
  token?: string;
  phoneCodeHash?: string;
  message?: string;
  session?: {
    name: string;
    userName: string;
    userId: number;
    isPremium: boolean;
    session: string;
  };
};

type AuthAttemptCreateBody = {
  authType: LoginType;
  phoneNo?: string;
  userName?: string;
  password?: string;
  name?: string;
};

const AUTH_POLL_INTERVAL = 1000;
const AUTH_POLL_TIMEOUT = 5 * 60 * 1000;

const USERNAME_RE = /^[a-zA-Z0-9_.@-]{3,64}$/;
const MIN_PASSWORD_LENGTH = 8;

type BootstrapValidation = {
  userName?: string;
  password?: string;
};

function validateBootstrapCreds(creds: {
  userName: string;
  password: string;
}): BootstrapValidation {
  const errors: BootstrapValidation = {};
  const userName = creds.userName.trim();
  if (!userName) {
    errors.userName = t("usernameRequired");
  } else if (!USERNAME_RE.test(userName)) {
    errors.userName = t("usernameInvalid");
  }
  if (!creds.password) {
    errors.password = t("passwordRequired");
  } else if (creds.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = t("passwordTooShort");
  }
  return errors;
}


// Native button with onClick: @tw-material Button's onPress is unreliable on
// Chrome Android (use-aria-button drops onClick when type="button" and the
// platform is Android, and React 18 touch handling can miss usePress).
function ActionButton({
  children,
  onClick,
  disabled,
  variant = "filledTonal",
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "filledTonal" | "text";
  className?: string;
}) {
  const base =
    variant === "text"
      ? "bg-transparent text-primary"
      : "bg-secondary-container text-on-secondary-container";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-8 h-12 min-w-24 text-label-large font-medium transition-colors disabled:opacity-60 ${base} ${className}`}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {children}
    </button>
  );
}

const initialState = {
  loginType: "phone" as LoginType,
  qrCode: "",
  step: 1,
  isLoading: false,
  form: {
    phoneCode: getCountryCode(),
    phoneNumber: "",
  } as FormState,
};

function getErrorStatus(error: unknown): number | undefined {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === "number" ? status : undefined;
  }
  return undefined;
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const body = error as { message?: string; data?: unknown; statusText?: string };
    if (body.data && typeof body.data === "object" && "message" in body.data) {
      const message = (body.data as { message?: unknown }).message;
      if (typeof message === "string" && message) {
        return translateServerMessage(message);
      }
    }
    if (body.data instanceof Response) {
      const statusText = body.data.statusText;
      if (statusText) {
        return translateServerMessage(statusText);
      }
    }
    if (typeof body.message === "string" && body.message) {
      return translateServerMessage(body.message);
    }
  }
  return t("requestFailed");
}

const Login = memo(() => {
  const { redirect } = useSearch({ from: "/_auth/login" });

  const [state, setState] = useState(initialState);
  const [mode, setMode] = useState<"loading" | "telegram" | "password" | "bootstrap">(
    "loading",
  );
  const [passwordLogin, setPasswordLogin] = useState({
    userName: "",
    password: "",
  });
  const [bootstrapCreds, setBootstrapCreds] = useState({
    userName: "",
    name: "",
    password: "",
  });
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);
  const [bootstrapReady, setBootstrapReady] = useState(false);
  const [isBootstrapStarting, setIsBootstrapStarting] = useState(false);
  const [bootstrapTouched, setBootstrapTouched] = useState(false);

  const { control, handleSubmit, getValues, setError } = useForm({
    defaultValues: initialState.form,
  });

  const fetchStatus = $api.useQuery(
    "get",
    "/auth/password/status",
    {},
    { retry: false, staleTime: 0 },
  );

  const createAttempt = $api.useMutation("post", "/auth/attempts");
  const sendCode = $api.useMutation("post", "/auth/attempts/{id}/phone/send-code");
  const signIn = $api.useMutation("post", "/auth/attempts/{id}/phone/sign-in");
  const passwordAuth = $api.useMutation("post", "/auth/attempts/{id}/password");
  const loginBootstrap = $api.useMutation("post", "/auth/password/bootstrap");
  const loginTelegram = $api.useMutation("post", "/auth/login");
  const loginPassword = $api.useMutation("post", "/auth/password/login");

  // The mutation handles from $api.useMutation are not referentially stable, so
  // keep them in a ref and expose stable callbacks. Otherwise `startAttempt`
  // would change identity on every render and the effect below would create a
  // new auth attempt in an infinite loop.
  const mutationsRef = useRef({
    createAttempt,
    sendCode,
    signIn,
    passwordAuth,
    loginBootstrap,
    loginTelegram,
    loginPassword,
  });
  mutationsRef.current = {
    createAttempt,
    sendCode,
    signIn,
    passwordAuth,
    loginBootstrap,
    loginTelegram,
    loginPassword,
  };

  const attemptIdRef = useRef<string>("");
  const pollRef = useRef<number | null>(null);
  const qrStartedRef = useRef(false);
  const seenCodeHashRef = useRef<string>("");
  const inFlightRef = useRef<{ method: string; payload: string } | null>(null);

  const finishLogin = useCallback(() => {
    window.location.replace(new URL(redirect || "/", window.location.origin));
  }, [redirect]);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => stopPolling, [stopPolling]);

  const bootstrapCredsRef = useRef(bootstrapCreds);
  bootstrapCredsRef.current = bootstrapCreds;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const bootstrapAccount = useCallback(
    async (
      attempt: AuthAttemptSnapshot,
      creds: { userName: string; name?: string; password: string },
    ) => {
      if (!creds.userName || !creds.password) {
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }
      const pending = inFlightRef.current;
      const payload = JSON.stringify([attempt.id, creds.userName, creds.password]);
      if (pending?.method === "bootstrap" && pending.payload === payload) {
        return;
      }
      inFlightRef.current = { method: "bootstrap", payload };
      try {
        await mutationsRef.current.loginBootstrap.mutateAsync({
          body: {
            userName: creds.userName,
            password: creds.password,
            name: creds.name || undefined,
            attemptId: attempt.id,
          },
        });
        finishLogin();
      } catch (error) {
        inFlightRef.current = null;
        toast.error(getErrorMessage(error));
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [finishLogin],
  );

  const applyAttemptSnapshot = useCallback(
    (attempt: AuthAttemptSnapshot) => {
      if (attempt.token) {
        setState((prev) => ({
          ...prev,
          qrCode: attempt.token ?? "",
        }));
      }
      if (attempt.phoneCodeHash && attempt.phoneCodeHash !== seenCodeHashRef.current) {
        seenCodeHashRef.current = attempt.phoneCodeHash;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          step: 2,
          form: { ...prev.form, otpCodeHash: attempt.phoneCodeHash },
        }));
      }
      if (attempt.state === "password_required") {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          step: 3,
        }));
      }
      if (attempt.state === "authenticated") {
        stopPolling();
        if (modeRef.current === "bootstrap") {
          bootstrapAccount(attempt, bootstrapCredsRef.current);
        } else {
          const session = attempt.session;
          if (session) {
            const payload = JSON.stringify(session);
            if (inFlightRef.current?.method === "login" && inFlightRef.current.payload === payload) {
              return;
            }
            inFlightRef.current = { method: "login", payload };
            mutationsRef.current.loginTelegram
              .mutateAsync({ body: session })
              .then(finishLogin)
              .catch((error) => {
                inFlightRef.current = null;
                toast.error(getErrorMessage(error));
              });
          }
        }
      }
      if (attempt.state === "failed" || attempt.state === "expired") {
        stopPolling();
        setState((prev) => ({ ...prev, isLoading: false }));
        if (attempt.message) {
          toast.error(attempt.message);
        }
      }
      if (attempt.state === "code_sent" && !attempt.phoneCodeHash) {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [bootstrapAccount, finishLogin, stopPolling],
  );

  const startPolling = useCallback(
    (attemptId: string) => {
      stopPolling();
      const startedAt = Date.now();
      pollRef.current = window.setInterval(async () => {
        if (Date.now() - startedAt > AUTH_POLL_TIMEOUT) {
          stopPolling();
          setState((prev) => ({ ...prev, isLoading: false }));
          toast.error(t("attemptExpired"));
          return;
        }
        try {
          const res = await fetch(`/api/auth/attempts/${encodeURIComponent(attemptId)}`);
          if (!res.ok) {
            return;
          }
          const attempt = await res.json();
          applyAttemptSnapshot(attempt);
        } catch {
          // ignore transient poll errors
        }
      }, AUTH_POLL_INTERVAL);
    },
    [applyAttemptSnapshot, stopPolling],
  );

  // Resolve auth mode from server status: 404 => password auth disabled => legacy Telegram flow.
  useEffect(() => {
    if (fetchStatus.isLoading) {
      return;
    }
    if (fetchStatus.error) {
      // 404 means password auth is disabled on the server: use the legacy
      // Telegram flow. Any other error (5xx, network) means the backend is
      // unreachable or broken; stay on the loading spinner instead of
      // pretending Telegram auth is available (which would spam attempts).
      if (getErrorStatus(fetchStatus.error) === 404) {
        setMode("telegram");
      }
      return;
    }
    const status = fetchStatus.data;
    if (!status || !status.enabled) {
      setMode("telegram");
      return;
    }
    setMode(status.bootstrapRequired ? "bootstrap" : "password");
  }, [fetchStatus.isLoading, fetchStatus.error, fetchStatus.data]);

  const startAttempt = useCallback(
    async (authType: LoginType, phoneNo?: string) => {
      const body: AuthAttemptCreateBody = { authType };
      if (phoneNo) {
        body.phoneNo = phoneNo;
      }
      if (modeRef.current === "bootstrap") {
        const creds = bootstrapCredsRef.current;
        body.userName = creds.userName;
        body.password = creds.password;
        body.name = creds.name || undefined;
      }
      const attempt = await mutationsRef.current.createAttempt.mutateAsync({ body });
      attemptIdRef.current = attempt.id;
      inFlightRef.current = null;
      setState((prev) => ({
        ...prev,
        step: 1,
        qrCode: attempt.token || "",
        form: { ...prev.form, otpCodeHash: attempt.phoneCodeHash },
      }));
      startPolling(attempt.id);
      return attempt;
    },
    [startPolling],
  );

  // start auth attempt when entering telegram flow
  useEffect(() => {
    if (mode !== "telegram" && mode !== "bootstrap") {
      return;
    }
    if (qrStartedRef.current) {
      return;
    }
    if (mode === "bootstrap") {
      return;
    }
    qrStartedRef.current = true;
    startAttempt(initialState.loginType).catch((error) => {
      qrStartedRef.current = false;
      toast.error(getErrorMessage(error));
    });
  }, [mode, startAttempt]);

  const onSubmit = useCallback(
    async ({ phoneNumber, otpCode, password, phoneCode }: FormState) => {
      try {
        if (state.step === 1 && state.loginType === "phone") {
          const fullPhone = `+${getPhoneCode(phoneCode)}${phoneNumber}`;
          setState((prev) => ({
            ...prev,
            isLoading: true,
            form: { ...prev.form, phoneNumber, phoneCode },
          }));
          if (!attemptIdRef.current) {
            await startAttempt("phone", fullPhone);
          }
          seenCodeHashRef.current = "";
          await mutationsRef.current.sendCode.mutateAsync({
            params: { path: { id: attemptIdRef.current } },
            body: { phoneNo: fullPhone },
          });
        } else if (state.step === 2 && state.loginType === "phone") {
          setState((prev) => ({ ...prev, isLoading: true }));
          const fullPhone = `+${getPhoneCode(phoneCode)}${phoneNumber}`;
          await mutationsRef.current.signIn.mutateAsync({
            params: { path: { id: attemptIdRef.current } },
            body: {
              phoneNo: fullPhone,
              phoneCode: otpCode,
              phoneCodeHash: state.form.otpCodeHash || "",
            },
          });
        } else if (state.step === 3) {
          setState((prev) => ({ ...prev, isLoading: true }));
          await mutationsRef.current.passwordAuth.mutateAsync({
            params: { path: { id: attemptIdRef.current } },
            body: { password: password || "" },
          });
        }
      } catch (error) {
        setState((prev) => ({ ...prev, isLoading: false }));
        const message = getErrorMessage(error);
        if (message.includes("PHONE_CODE_INVALID")) {
          setError("otpCode", { message: t("invalidOtp") });
        } else {
          toast.error(message);
        }
      }
    },
    [state.step, state.loginType, state.form.otpCodeHash, startAttempt, setError],
  );

  const onInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = getTypedNumber(e.target.value, getValues("phoneCode"));
      e.target.value = value || "";
    },
    [],
  );

  const bootstrapErrors = validateBootstrapCreds(bootstrapCreds);
  const bootstrapHasErrors =
    !!bootstrapErrors.userName || !!bootstrapErrors.password;

  const onStartBootstrap = useCallback(async () => {
    setBootstrapTouched(true);
    if (bootstrapHasErrors) {
      return;
    }
    setIsBootstrapStarting(true);
    try {
      await startAttempt(state.loginType);
      setBootstrapReady(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsBootstrapStarting(false);
    }
  }, [bootstrapHasErrors, bootstrapErrors, startAttempt, state.loginType]);

  const onPasswordLogin = useCallback(async () => {
    if (!passwordLogin.userName || !passwordLogin.password) {
      toast.error(t("usernameAndPasswordRequired"));
      return;
    }
    setIsPasswordLoading(true);
    try {
      await mutationsRef.current.loginPassword.mutateAsync({
        body: {
          userName: passwordLogin.userName,
          password: passwordLogin.password,
        },
      });
      finishLogin();
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 401) {
        toast.error(t("invalidCredentials"));
      } else if (status === 429) {
        toast.error(t("tooManyAttempts"));
      } else {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setIsPasswordLoading(false);
    }
  }, [passwordLogin, finishLogin]);

  if (mode === "loading") {
    const statusFailed =
      !fetchStatus.isLoading && !!fetchStatus.error && getErrorStatus(fetchStatus.error) !== 404;
    return (
      <div className="m-auto flex rounded-large max-w-md flex-col justify-center items-center bg-surface mt-6 gap-4 px-4 pt-6 pb-20">
        <Spinner className="size-10" />
        {statusFailed && (
          <>
            <p className="text-sm text-on-surface-variant text-center max-w-xs">
              {t("serverUnreachable")}
            </p>
            <ActionButton
              className="max-w-xs text-inherit"
              onClick={() => fetchStatus.refetch()}
            >
              {t("retry")}
            </ActionButton>
          </>
        )}
      </div>
    );
  }

  if (mode === "password") {
    return (
      <div className="m-auto flex rounded-large max-w-md flex-col justify-center items-center bg-surface mt-6 gap-4 px-4 pt-6 pb-20">
        <form
          autoComplete="off"
          className="w-full flex flex-col items-center gap-8"
          onSubmit={(e) => {
            e.preventDefault();
            onPasswordLogin();
          }}
        >
          <h2 className="text-xl font-semibold text-on-surface mt-4">{t("signIn")}</h2>
          <Input
            isRequired
            size="lg"
            label={t("username")}
            labelPlacement="outside"
            variant="bordered"
            className="max-w-xs"
            autoComplete="username"
            value={passwordLogin.userName}
            onChange={(e) =>
              setPasswordLogin((prev) => ({ ...prev, userName: e.target.value }))
            }
          />
          <Input
            isRequired
            size="lg"
            type="password"
            label={t("password")}
            labelPlacement="outside"
            variant="bordered"
            className="max-w-xs"
            autoComplete="current-password"
            value={passwordLogin.password}
            onChange={(e) =>
              setPasswordLogin((prev) => ({ ...prev, password: e.target.value }))
            }
          />
          <SafeButton
            type="submit"
            variant="filledTonal"
            isLoading={isPasswordLoading}
            className="w-full max-w-xs"
          >
            {isPasswordLoading ? t("pleaseWait") : t("login")}
          </SafeButton>
        </form>
      </div>
    );
  }

  const isBootstrap = mode === "bootstrap";

  return (
    <div className="m-auto flex rounded-large max-w-md flex-col justify-center items-center bg-surface mt-6 gap-4 px-4 pt-6 pb-20">
      {isBootstrap && (
        <div className="w-full flex flex-col items-center gap-4">
          <h2 className="text-xl font-semibold text-on-surface mt-4">
            {t("bootstrapTitle")}
          </h2>
          <p className="text-sm text-on-surface-variant max-w-xs text-center">
            {t("bootstrapDescription")}
          </p>
          <Input
            isRequired
            size="lg"
            label={t("username")}
            labelPlacement="outside"
            variant="bordered"
            className="max-w-xs"
            autoComplete="username"
            autoCapitalize="none"
            isInvalid={bootstrapTouched && !!bootstrapErrors.userName}
            errorMessage={bootstrapTouched ? bootstrapErrors.userName : undefined}
            value={bootstrapCreds.userName}
            onChange={(e) => {
              setBootstrapTouched(true);
              setBootstrapCreds((prev) => ({ ...prev, userName: e.target.value }));
            }}
          />
          <Input
            isRequired
            size="lg"
            label={t("displayName")}
            labelPlacement="outside"
            variant="bordered"
            className="max-w-xs"
            value={bootstrapCreds.name}
            onChange={(e) =>
              setBootstrapCreds((prev) => ({ ...prev, name: e.target.value }))
            }
          />
          <Input
            isRequired
            size="lg"
            type="password"
            label={t("password")}
            labelPlacement="outside"
            variant="bordered"
            className="max-w-xs"
            autoComplete="new-password"
            isInvalid={bootstrapTouched && !!bootstrapErrors.password}
            errorMessage={bootstrapTouched ? bootstrapErrors.password : undefined}
            value={bootstrapCreds.password}
            onChange={(e) => {
              setBootstrapTouched(true);
              setBootstrapCreds((prev) => ({ ...prev, password: e.target.value }));
            }}
          />
          {!bootstrapReady && (
            <ActionButton
              className="max-w-xs w-full text-inherit"
              disabled={isBootstrapStarting}
              onClick={onStartBootstrap}
            >
              {isBootstrapStarting ? t("pleaseWait") : t("continueWithTelegram")}
            </ActionButton>
          )}
          {!bootstrapReady && bootstrapTouched && bootstrapHasErrors && (
            <p className="text-xs text-error text-center max-w-xs">
              {t("fixHighlightedFields")}
            </p>
          )}
        </div>
      )}

      {(!isBootstrap || bootstrapReady) && (
      <form
        autoComplete="off"
        className="w-full flex flex-col items-center gap-8"
        onSubmit={handleSubmit(onSubmit)}
      >
        {state.loginType === "phone" ? (
          <>
            {!isBootstrap && <TelegramIcon className="size-40" />}
            {state.step === 1 && (
              <Controller
                name="phoneNumber"
                control={control}
                rules={{ required: true }}
                render={({ field, fieldState: { error } }) => (
                  <Input
                    isRequired
                    size="lg"
                    label={t("phoneNumber")}
                    labelPlacement="outside"
                    variant="bordered"
                    className="max-w-xs"
                    isInvalid={!!error}
                    errorMessage={error?.message}
                    startContent={
                      <Controller
                        name="phoneCode"
                        control={control}
                        render={({ field: innerField }) => (
                          <PhoneNoPicker field={innerField} />
                        )}
                      />
                    }
                    {...field}
                    onChange={(e) => {
                      onInputChange(e);
                      field.onChange(e);
                    }}
                  />
                )}
              />
            )}
            {state.step === 2 && (
              <Controller
                name="otpCode"
                control={control}
                rules={{ required: true }}
                render={({ field, fieldState: { error } }) => (
                  <Input
                    isRequired
                    size="lg"
                    label={t("otpCode")}
                    labelPlacement="outside"
                    className="max-w-xs"
                    variant="bordered"
                    isInvalid={!!error}
                    errorMessage={error?.message}
                    {...field}
                  />
                )}
              />
            )}
          </>
        ) : (
          <div className="min-h-64 grid place-content-center">
            {state.step !== 3 && state.qrCode && <QrCode qrCode={state.qrCode} />}

            {state.step !== 3 && !state.qrCode && <Spinner className="size-10" />}
          </div>
        )}

        {state.step === 3 && (
          <Controller
            name="password"
            control={control}
            rules={{ required: true }}
            render={({ field, fieldState: { error } }) => (
              <Input
                isRequired
                size="lg"
                label={t("twoFactorPassword")}
                className="max-w-xs"
                variant="bordered"
                isInvalid={!!error}
                errorMessage={error?.message}
                type="password"
                {...field}
              />
            )}
          />
        )}

        {isBootstrap && bootstrapReady && (
          <ActionButton
            variant="text"
            className="max-w-xs text-inherit"
            onClick={() => {
              setBootstrapReady(false);
              stopPolling();
              attemptIdRef.current = "";
              inFlightRef.current = null;
              setState((prev) => ({
                ...prev,
                step: 1,
                qrCode: "",
                isLoading: false,
                form: { ...prev.form, otpCodeHash: undefined },
              }));
            }}
          >
            {t("changeCredentials")}
          </ActionButton>
        )}

        <div className="flex flex-col gap-6 w-full items-center mt-4">
          {(state.loginType === "phone" || state.step === 3) && (
            <SafeButton
              type="submit"
              variant="filledTonal"
              isLoading={state.isLoading}
              className="w-full max-w-xs"
            >
              {state.isLoading
                ? t("pleaseWait")
                : state.step === 1
                  ? t("next")
                  : t("login")}
            </SafeButton>
          )}
          {state.step !== 3 && (
            <ActionButton
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  loginType: prev.loginType === "qr" ? "phone" : "qr",
                }))
              }
              className="max-w-xs w-full text-inherit"
            >
              {state.loginType === "qr" ? t("phoneLogin") : t("qrLogin")}
            </ActionButton>
          )}
        </div>
      </form>
      )}
    </div>
  );
});

Login.displayName = "Login";

export { Login };
export default Login;
