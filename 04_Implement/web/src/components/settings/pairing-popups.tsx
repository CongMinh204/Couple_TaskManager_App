"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CancelButton, Popup } from "@/components/ui/popup";
import { message } from "@/constants/messages";
import { useUpdateSettings } from "@/hooks/use-account";
import { useJoinPair, useUnpair } from "@/hooks/use-pairing";
import { errorText } from "@/lib/error-text";
import { previewInvite } from "@/services/pairing";
import { INVITE_LENGTH, normalizeInviteInput } from "@/shared/invite-code";
import { NICKNAME_MAX } from "@/shared/settings-schema";
import { ErrorLine, TextField } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

/** "Biệt danh": the user's own name for the partner. Empty brings back their real name. */
export function NicknamePopup({ me: { partner }, settings, onClose }: PopupProps) {
  const update = useUpdateSettings();
  const [name, setName] = useState(settings.partnerNickname ?? "");
  if (!partner) return null;
  return (
    <Popup
      title={`Biệt danh của ${partner.ownName}`}
      description={`Chỉ mình bạn thấy, hiện thay tên ${partner.ownName} trong cả app`}
      onClose={onClose}
      onSave={() => update.mutate({ partnerNickname: name.trim() || null }, { onSuccess: onClose })}
      footer={
        <>
          <CancelButton />
          <Button type="submit" size="popup" disabled={update.isPending}>
            Lưu
          </Button>
        </>
      }
    >
      <TextField label="Biệt danh" data-focus maxLength={NICKNAME_MAX} value={name} onChange={(e) => setName(e.target.value)} />
      <p className="mt-1.5 flex justify-between gap-3 text-[13px] text-ink-muted">
        <span>Để trống thì hiện tên {partner.ownName}</span>
        <span>
          {name.length}/{NICKNAME_MAX}
        </span>
      </p>
      <ErrorLine>{update.isError && errorText(update.error)}</ErrorLine>
    </Popup>
  );
}

/** Six boxes over one real input: paste, autofill and screen readers just work. */
function CodeInput({ value, onChange, invalid }: { value: string; onChange: (code: string) => void; invalid: boolean }) {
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
        aria-label="Mã của người ấy"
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
        title={`Ghép cặp với ${name}?`}
        description="Hai bạn sẽ xem được dữ liệu của nhau, trừ việc riêng tư. Bạn có thể hủy ghép cặp bất cứ lúc nào."
        onClose={onClose}
        onSave={() =>
          join.mutate(code, {
            onSuccess: () => {
              say(message("MSG23", { name }));
              onClose();
            },
          })
        }
        footer={
          <>
            <CancelButton />
            <Button type="submit" size="popup" disabled={join.isPending}>
              Ghép cặp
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
      title="Nhập mã của người ấy"
      description="Không phân biệt chữ hoa, chữ thường"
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
            Ghép cặp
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
      <ErrorLine>{error && errorText(error)}</ErrorLine>
    </Popup>
  );
}

/** UC-41. */
export function UnpairPopup({ me: { partner }, onClose }: PopupProps) {
  const unpair = useUnpair();
  if (!partner) return null;
  return (
    <Popup
      title={`Hủy ghép cặp với ${partner.displayName}?`}
      description="Hai bạn sẽ không còn xem được dữ liệu của nhau. Dữ liệu của mỗi người vẫn được giữ."
      onClose={onClose}
      footer={
        <>
          <CancelButton>Không</CancelButton>
          <Button
            variant="red"
            size="popup"
            disabled={unpair.isPending}
            onClick={() => unpair.mutate(undefined, { onSuccess: onClose })}
          >
            Hủy ghép cặp
          </Button>
        </>
      }
    >
      {unpair.isError && <ErrorLine>{errorText(unpair.error)}</ErrorLine>}
    </Popup>
  );
}
