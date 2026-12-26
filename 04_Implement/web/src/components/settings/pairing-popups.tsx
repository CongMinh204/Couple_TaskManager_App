"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CancelButton, Popup } from "@/components/ui/popup";
import { useUpdateSettings } from "@/hooks/use-account";
import { useJoinPair, useUnpair } from "@/hooks/use-pairing";
import { useTexts } from "@/i18n/use-texts";
import { errorText } from "@/lib/error-text";
import { previewInvite } from "@/services/pairing";
import { INVITE_LENGTH, normalizeInviteInput } from "@/shared/invite-code";
import { NICKNAME_MAX } from "@/shared/settings-schema";
import { ErrorLine, TextField } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

/** "Biệt danh": the user's own name for the partner. Empty brings back their real name. */
export function NicknamePopup({ me: { partner }, settings, onClose }: PopupProps) {
  const t = useTexts();
  const update = useUpdateSettings();
  const [name, setName] = useState(settings.partnerNickname ?? "");
  if (!partner) return null;
  return (
    <Popup
      title={t.settings.popups.nicknameOf(partner.ownName)}
      description={t.settings.popups.nicknameWords(partner.ownName)}
      onClose={onClose}
      onSave={() => update.mutate({ partnerNickname: name.trim() || null }, { onSuccess: onClose })}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={update.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <TextField label={t.settings.nickname} data-focus maxLength={NICKNAME_MAX} value={name} onChange={(e) => setName(e.target.value)} />
      <p className="mt-1.5 flex justify-between gap-3 text-[13px] text-ink-muted">
        <span>{t.settings.popups.nicknameEmpty(partner.ownName)}</span>
        <span>
          {name.length}/{NICKNAME_MAX}
        </span>
      </p>
      <ErrorLine>{update.isError && errorText(t, update.error)}</ErrorLine>
    </Popup>
  );
}

/** Six boxes over one real input: paste, autofill and screen readers just work. */
function CodeInput({ value, onChange, invalid }: { value: string; onChange: (code: string) => void; invalid: boolean }) {
  const t = useTexts();
  return (
    <div className="relative flex gap-2">
      {Array.from({ length: INVITE_LENGTH }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`grid h-[54px] flex-1 place-items-center rounded-[10px] border bg-surface text-[20px] font-bold ${
            i === Math.min(value.length, INVITE_LENGTH - 1) ? "border-ink" : "border-outline"
          }`}
        >
          {value[i]}
        </span>
      ))}
      <input
        data-focus
        aria-label={t.settings.popups.theirCode}
        aria-invalid={invalid}
        autoComplete="one-time-code"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={12}
        value={value}
        onChange={(e) => onChange(normalizeInviteInput(e.target.value))}
        className="absolute inset-0 w-full cursor-text rounded-[10px] bg-transparent text-transparent caret-transparent outline-none"
      />
    </div>
  );
}

/** UC-40: the code first shows whose it is, then links both people. */
export function CodePopup({ onClose, say }: PopupProps) {
  const t = useTexts();
  const [code, setCode] = useState("");
  const look = useMutation({ networkMode: "always", mutationFn: previewInvite });
  const join = useJoinPair();
  const error = look.error ?? join.error;

  const found = !error && look.data;
  if (found) {
    const { displayName: name } = found;
    return (
      <Popup
        key="ask"
        title={t.settings.popups.pairWith(name)}
        description={t.settings.popups.pairWords}
        onClose={onClose}
        onSave={() =>
          join.mutate(code, {
            onSuccess: () => {
              say(t.messages.MSG23(name));
              onClose();
            },
          })
        }
        footer={
          <>
            <CancelButton />
            <Button type="submit" size="popup" disabled={join.isPending}>
              {t.settings.popups.pair}
            </Button>
          </>
        }
      >
        <div className="grid place-items-center py-1">
          <Avatar name={name} src={found.avatarUrl} size={64} partner plain />
        </div>
      </Popup>
    );
  }
  return (
    <Popup
      key="code"
      title={t.settings.popups.enterCode}
      description={t.settings.popups.enterCodeWords}
      onClose={onClose}
      onSave={() => {
        if (code.length !== INVITE_LENGTH || look.isPending) return;
        join.reset();
        look.mutate(code);
      }}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={code.length !== INVITE_LENGTH || look.isPending}>
            {t.settings.popups.pair}
          </Button>
        </>
      }
    >
      <CodeInput
        value={code}
        invalid={!!error}
        onChange={(next) => {
          setCode(next);
          look.reset();
          join.reset();
        }}
      />
      <ErrorLine>{error && errorText(t, error)}</ErrorLine>
    </Popup>
  );
}

/** UC-41. */
export function UnpairPopup({ me: { partner }, onClose }: PopupProps) {
  const t = useTexts();
  const unpair = useUnpair();
  if (!partner) return null;
  return (
    <Popup
      title={t.settings.popups.unpairFrom(partner.displayName)}
      description={t.settings.popups.unpairWords}
      onClose={onClose}
      footer={
        <>
          <CancelButton>{t.common.no}</CancelButton>
          <Button
            variant="red"
            size="popup"
            disabled={unpair.isPending}
            onClick={() => unpair.mutate(undefined, { onSuccess: onClose })}
          >
            {t.settings.unpair}
          </Button>
        </>
      }
    >
      {unpair.isError && <ErrorLine>{errorText(t, unpair.error)}</ErrorLine>}
    </Popup>
  );
}
