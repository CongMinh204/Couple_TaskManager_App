import type { Metadata } from "next";
import { SpikePanel } from "./spike-panel";

export const metadata: Metadata = { title: "Cúp pồ · thử nghiệm" };

export default function SpikePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-[18px] pt-12 pb-16">
      <h1 className="text-[30px] font-bold leading-tight tracking-tight">Thử nghiệm</h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        Giai đoạn 0: kiểm tra thông báo đẩy (S1) và tác vụ mỗi phút (S2, S3). Trang này sẽ bị gỡ trước giai đoạn 1.
      </p>
      <SpikePanel vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
    </main>
  );
}
