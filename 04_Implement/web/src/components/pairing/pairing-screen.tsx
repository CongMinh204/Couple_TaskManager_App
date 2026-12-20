"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { message, type MessageCode } from "@/constants/messages";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icons";
import { useCreateInvite, useJoinPair, usePairing, useUnpair } from "@/hooks/use-pairing";
import { utcOffsetLabel } from "@/lib/dates";
import { ApiClientError } from "@/services/api-client";
import { previewInvite } from "@/services/pairing";
import type { PartnerDto } from "@/server/dtos/session";
import { CodeInput as CodeInputWrapper } from "./code-input";

const section = "flex flex-col gap-2";
const label = "text-[13px] font-semibold text-ink-muted";
const card = "rounded-[10px] border border-hairline bg-surface";

function errorCode(error: unknown): MessageCode | "OFFLINE" | "ERROR" {
  if (typeof navigator !== "undefined" && !navigator.onLine) return "OFFLINE";
  if (error instanceof ApiClientError && ["MSG24", "MSG25", "MSG26"].includes(error.error.code)) {
    return error.error.code as MessageCode;
  }
  return "ERROR";
}

function errorText(code: ReturnType<typeof errorCode>) {
  if (code === "OFFLINE") return message("MSG04");
  if (code === "ERROR") return "Có lỗi xảy ra. Vui lòng thử lại.";
  return message(code);
}

export function PairingScreen() {
  const pairing = usePairing();
  const data = pairing.data;
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-3.5 px-[18px] pt-11 pb-8">
      <div className="-ml-2 flex items-center gap-2">
        <Link href="/settings" aria-label="Quay lại" className="grid size-10 place-items-center rounded-lg hover:bg-track">
          <Icon name="back" />
        </Link>
        <h2 className="text-[17px] font-bold">Ghép cặp</h2>
      </div>
      {pairing.isPending && <div className="h-40 animate-pulse rounded-[10px] bg-surface" />}
      {pairing.isError && <p className="text-sm text-danger">{errorText(errorCode(pairing.error))}</p>}
      {data?.paired && data.partner && <Paired partner={data.partner} pairedAt={data.pairedAt} />}
      {data && !data.paired && (
        <NotPaired code={data.invite?.code ?? null} expiresAt={data.invite?.expiresAt ?? null} onPaired={setToast} />
      )}
      {toast && <Toast text={toast} />}
    </main>
  );
}

function NotPaired({
  code,
  expiresAt,
  onPaired,
}: {
  code: string | null;
  expiresAt: string | null;
  onPaired: (toast: string) => void;
}) {
  const createInvite = useCreateInvite();
  const join = useJoinPair();
  const [copied, setCopied] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState<ReturnType<typeof errorCode> | null>(null);
  const [checking, setChecking] = useState(false);
  const [preview, setPreview] = useState<PartnerDto | null>(null);

  async function copy() {
    if (!code) return;
    await navigator.clipboard.writeText(code).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function check() {
    setError(null);
    setChecking(true);
    try {
      setPreview(await previewInvite(input));
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setChecking(false);
    }
  }

  function confirm() {
    const name = preview?.displayName ?? "";
    join.mutate(input, {
      onSuccess: () => onPaired(message("MSG23", { name })),
      onError: (e) => setError(errorCode(e)),
      onSettled: () => setPreview(null),
    });
  }

  return (
    <>
      <div className={`${card} flex items-center gap-2 px-3 py-2.5 text-[13px] text-ink-muted`}>
        Bạn chưa ghép cặp. Gửi mã mời cho người ấy, hoặc nhập mã người ấy gửi cho bạn.
      </div>

      <section className={section}>
        <span className={label}>Mã mời của bạn</span>
        <div className={`${card} flex flex-col items-center gap-3 p-4`}>
          <div className="pl-[.32em] text-[32px] font-bold tracking-[.32em]" aria-live="polite">
            {code ?? "······"}
          </div>
          {expiresAt && <Remaining expiresAt={expiresAt} />}
          <div className="flex w-full gap-2">
            <Button onClick={copy} disabled={!code}>
              {copied ? message("MSG22") : "Sao chép mã"}
            </Button>
            <Button variant="secondary" onClick={() => createInvite.mutate()} disabled={createInvite.isPending}>
              Tạo mã mới
            </Button>
          </div>
        </div>
      </section>

      <section className={section}>
        <span className={label}>Nhập mã của người ấy</span>
        <div className={`${card} flex flex-col gap-3 p-4`}>
          <CodeInputWrapper value={input} onChange={(v) => (setInput(v), setError(null))} invalid={error !== null} />
          {error && (
            <p role="alert" className="text-center text-[13px] font-medium text-danger">
              {errorText(error)}
            </p>
          )}
          <Button onClick={check} disabled={input.length !== 6 || checking}>
            Ghép cặp
          </Button>
        </div>
      </section>

      <p className="text-center text-xs text-ink-muted">
        App không gửi email. Bạn tự gửi mã qua Zalo, Messenger hay bất kỳ cách nào.
      </p>

      <ConfirmDialog open={preview !== null} onClose={() => setPreview(null)}>
        {preview && (
          <>
            <span className="self-center">
              <Avatar name={preview.displayName} size={56} partner />
            </span>
            <h3 className="text-[17px] font-bold">Ghép cặp với {preview.displayName}?</h3>
            <p className="text-sm text-ink-muted">
              Hai bạn sẽ xem được dữ liệu của nhau, trừ việc riêng tư. Bạn có thể hủy ghép cặp bất cứ lúc nào.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setPreview(null)}>Hủy</Button>
              <Button onClick={confirm} disabled={join.isPending}>Ghép cặp</Button>
            </div>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}


function Paired({ partner, pairedAt }: { partner: PartnerDto; pairedAt: string | null }) {
  const unpair = useUnpair();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <section className={section}>
        <span className={label}>Người ấy</span>
        <div className={`${card} px-3.5 pt-3.5 pb-1`}>
          <div className="flex items-center gap-3 pb-2.5">
            <Avatar name={partner.displayName} size={48} partner />
            <div>
              <b className="text-base">{partner.displayName}</b>
              {partner.maskedEmail && <div className="text-xs text-ink-muted">{partner.maskedEmail}</div>}
            </div>
          </div>
          <div className="flex items-center gap-3 border-t border-hairline px-1 py-[11px]">
            <span className="text-ink-muted"><Icon name="globe" /></span>
            <span className="flex-1">Múi giờ</span>
            <span className="text-sm text-ink-muted">{`${partner.timeZone} (${utcOffsetLabel(partner.timeZone)})`}</span>
          </div>
          {pairedAt && (
            <div className="flex items-center gap-3 border-t border-hairline px-1 py-[11px]">
              <span className="text-ink-muted"><Icon name="calendar" /></span>
              <span className="flex-1">Ghép cặp từ</span>
              <span className="text-sm text-ink-muted">{new Date(pairedAt).toLocaleDateString("vi-VN")}</span>
            </div>
          )}
        </div>
      </section>
      <Button variant="danger" onClick={() => setAsking(true)}>Hủy ghép cặp</Button>
      <p className="text-center text-xs text-ink-muted">
        Sau khi hủy, hai bạn không còn thấy dữ liệu của nhau. Dữ liệu của mỗi người vẫn được giữ.
      </p>
      {unpair.isError && <p role="alert" className="text-center text-sm text-danger">{errorText(errorCode(unpair.error))}</p>}
      <ConfirmDialog open={asking} onClose={() => setAsking(false)}>
        <h3 className="text-[17px] font-bold">{message("MSG27", { name: partner.displayName })}</h3>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setAsking(false)}>Không</Button>
          <Button
            className="!bg-danger !text-paper"
            disabled={unpair.isPending}
            onClick={() => unpair.mutate(undefined, { onSettled: () => setAsking(false) })}
          >
            Hủy ghép cặp
          </Button>
        </div>
      </ConfirmDialog>
    </>
  );
}

/** "Hết hạn sau 23 giờ 59 phút · dùng được 1 lần", updated every 30 seconds. */
function Remaining({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const minutes = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 60_000));
  const text = minutes <= 0 ? "Mã đã hết hạn, hãy tạo mã mới" : `Hết hạn sau ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút · dùng được 1 lần`;
  return <div className="text-xs text-ink-muted">{text}</div>;
}

function Toast({ text }: { text: string }) {
  return (
    <div role="status" className="fixed inset-x-0 bottom-[96px] z-20 mx-auto w-fit max-w-[90%] rounded-lg bg-ink px-4 py-2.5 text-sm text-on-ink shadow-lg min-[880px]:bottom-8">
      {text}
    </div>
  );
}
