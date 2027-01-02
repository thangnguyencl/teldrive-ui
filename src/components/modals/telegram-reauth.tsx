import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@tw-material/react";
import toast from "react-hot-toast";

import { t, translateServerMessage } from "@/i18n";
import { SafeButton } from "@/components/safe-button";

type ReauthAttempt = {
  id: string;
  authType: string;
  state: string;
  phoneCodeHash?: string;
  session?: { userId: number; userName: string; name: string; isPremium: boolean; session: string };
  message?: string;
};

const POLL_INTERVAL = 2000;
const POLL_TIMEOUT = 10 * 60 * 1000;

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.message === "string") return translateServerMessage(body.message);
  } catch {
    // ignore
  }
  return translateServerMessage(res.statusText || "request failed");
}

/**
 * TelegramReauthModal lets a signed-in user (password auth) link a fresh
 * Telegram session via phone OTP (+ 2FA password when enabled). The endpoints
 * are protected by the current web session cookie and only refresh the
 * Telegram session of the signed-in user.
 */
export const TelegramReauthModal = memo(
  ({
    open,
    onOpenChange,
    onSuccess,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
  }) => {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [password2fa, setPassword2fa] = useState("");
    const [loading, setLoading] = useState(false);
    const [attemptId, setAttemptId] = useState("");
    const [codeHash, setCodeHash] = useState("");
    const [message, setMessage] = useState("");

    const attemptIdRef = useRef("");
    const pollRef = useRef<number | null>(null);
    const startedAtRef = useRef(0);
    const seenHashRef = useRef("");
    const stepRef = useRef<1 | 2 | 3>(1);
    stepRef.current = step;

    const stopPolling = useCallback(() => {
      if (pollRef.current !== null) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }, []);

    const reset = useCallback(() => {
      stopPolling();
      attemptIdRef.current = "";
      seenHashRef.current = "";
      setAttemptId("");
      setCodeHash("");
      setStep(1);
      setPhone("");
      setOtp("");
      setPassword2fa("");
      setMessage("");
      setLoading(false);
    }, [stopPolling]);

    useEffect(() => {
      if (!open) {
        reset();
        const id = attemptIdRef.current;
        if (id) {
          void fetch(`/api/auth/telegram/attempts/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
        }
      }
    }, [open, reset]);

    useEffect(() => stopPolling, [stopPolling]);

    const applySnapshot = useCallback(
      (attempt: ReauthAttempt) => {
        if (attempt.phoneCodeHash && attempt.phoneCodeHash !== seenHashRef.current) {
          seenHashRef.current = attempt.phoneCodeHash;
          setCodeHash(attempt.phoneCodeHash);
          setLoading(false);
          setStep(2);
        }
        if (attempt.state === "password_required") {
          setLoading(false);
          setStep(3);
        }
        if (attempt.state === "authenticated") {
          stopPolling();
          setLoading(false);
          toast.success(t("reauthSuccess"));
          onOpenChange(false);
          onSuccess?.();
        }
        if (attempt.state === "failed" || attempt.state === "expired") {
          stopPolling();
          setLoading(false);
          setMessage(attempt.message || t("attemptExpired"));
          if (attempt.message) toast.error(translateServerMessage(attempt.message));
        }
      },
      [onOpenChange, onSuccess, stopPolling],
    );

    const startPolling = useCallback(
      (id: string) => {
        stopPolling();
        startedAtRef.current = Date.now();
        pollRef.current = window.setInterval(async () => {
          if (Date.now() - startedAtRef.current > POLL_TIMEOUT) {
            stopPolling();
            setLoading(false);
            toast.error(t("attemptExpired"));
            return;
          }
          try {
            const res = await fetch(`/api/auth/telegram/attempts/${encodeURIComponent(id)}`);
            if (!res.ok) return;
            const attempt = (await res.json()) as ReauthAttempt;
            applySnapshot(attempt);
          } catch {
            // ignore transient poll errors
          }
        }, POLL_INTERVAL);
      },
      [applySnapshot, stopPolling],
    );

    const sendCode = useCallback(async () => {
      const p = phone.trim();
      if (!p) {
        setMessage(t("phoneRequired"));
        return;
      }
      setLoading(true);
      setMessage("");
      try {
        const res = await fetch("/api/auth/telegram/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ authType: "phone", phoneNo: p }),
        });
        if (!res.ok) {
          throw new Error(await readError(res));
        }
        const attempt = (await res.json()) as ReauthAttempt;
        attemptIdRef.current = attempt.id;
        setAttemptId(attempt.id);
        setStep(2);
        startPolling(attempt.id);
        // The phone code was sent during attempt creation; poll for code_sent/password_required.
      } catch (error) {
        setLoading(false);
        setMessage(error instanceof Error ? error.message : t("requestFailed"));
        toast.error(error instanceof Error ? error.message : t("requestFailed"));
      }
    }, [phone, startPolling]);

    const verifyOtp = useCallback(async () => {
      if (!attemptId || !otp.trim()) {
        setMessage(t("otpRequired"));
        return;
      }
      setLoading(true);
      setMessage("");
      try {
        const res = await fetch(
          `/api/auth/telegram/attempts/${encodeURIComponent(attemptId)}/phone/sign-in`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNo: phone.trim(), phoneCode: otp.trim(), phoneCodeHash: codeHash }),
          },
        );
        if (!res.ok) {
          throw new Error(await readError(res));
        }
        // Poll handles the transition (authenticated / password_required / error).
      } catch (error) {
        setLoading(false);
        setMessage(error instanceof Error ? error.message : t("requestFailed"));
        toast.error(error instanceof Error ? error.message : t("requestFailed"));
      }
    }, [attemptId, codeHash, otp, phone]);

    const verifyPassword = useCallback(async () => {
      if (!attemptId || !password2fa) {
        setMessage(t("twoFactorRequired"));
        return;
      }
      setLoading(true);
      setMessage("");
      try {
        const res = await fetch(`/api/auth/telegram/attempts/${encodeURIComponent(attemptId)}/password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: password2fa }),
        });
        if (!res.ok) {
          throw new Error(await readError(res));
        }
      } catch (error) {
        setLoading(false);
        setMessage(error instanceof Error ? error.message : t("requestFailed"));
        toast.error(error instanceof Error ? error.message : t("requestFailed"));
      }
    }, [attemptId, password2fa]);

    return (
      <Modal
        isOpen={open}
        onOpenChange={onOpenChange}
        size="md"
        backdrop="blur"
        placement="center"
        scrollBehavior="inside"
        classNames={{
          wrapper: "p-2 sm:p-4",
          base: "bg-surface w-full max-w-[calc(100vw-1rem)] sm:max-w-lg max-h-[90dvh]",
          body: "overflow-y-auto",
        }}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col gap-1 pr-10">{t("reauthTitle")}</ModalHeader>
          <ModalBody>
            <p className="text-sm text-on-surface-variant break-words">{t("reauthDesc")}</p>
            {step === 1 && (
              <Input
                label={t("phoneNumber")}
                placeholder="+84901234567"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onValueChange={setPhone}
                isDisabled={loading}
              />
            )}
            {step === 2 && (
              <Input
                label={t("otpCode")}
                inputMode="numeric"
                autoComplete="one-time-code"
                enterKeyHint="done"
                value={otp}
                onValueChange={setOtp}
                isDisabled={loading}
                autoFocus
              />
            )}
            {step === 3 && (
              <Input
                label={t("twoFactorPassword")}
                type="password"
                value={password2fa}
                onValueChange={setPassword2fa}
                isDisabled={loading}
                autoFocus
              />
            )}
            {message && <p className="text-sm text-error">{message}</p>}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <Spinner size="sm" /> {t("reauthWorking")}
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <SafeButton variant="text" className="w-full sm:w-auto" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </SafeButton>
            {step === 1 && (
              <SafeButton variant="filledTonal" className="w-full sm:w-auto" isLoading={loading} onClick={sendCode}>
                {t("reauthSendCode")}
              </SafeButton>
            )}
            {step === 2 && (
              <SafeButton variant="filledTonal" className="w-full sm:w-auto" isLoading={loading} onClick={verifyOtp}>
                {t("reauthVerifyOtp")}
              </SafeButton>
            )}
            {step === 3 && (
              <SafeButton variant="filledTonal" className="w-full sm:w-auto" isLoading={loading} onClick={verifyPassword}>
                {t("reauthVerifyPassword")}
              </SafeButton>
            )}
          </ModalFooter>
        </ModalContent>
      </Modal>
    );
  },
);
