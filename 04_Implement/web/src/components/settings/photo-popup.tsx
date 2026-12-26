"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CancelButton, Popup } from "@/components/ui/popup";
import { Slider } from "@/components/ui/slider";
import { useSaveAvatar } from "@/hooks/use-account";
import { useTexts } from "@/i18n/use-texts";
import { cropSquare, dragCrop, WHOLE, type Crop } from "@/lib/crop";
import { errorText } from "@/lib/error-text";
import { AVATAR_SIDE, PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/shared/avatar";
import { ErrorLine } from "./popup-parts";
import type { PopupProps } from "./settings-popup";

/** The photo fills this square; the circle, which is what will be seen, is a little smaller. */
const BOX = 240;
const EDGE = 12;
const CIRCLE = BOX - 2 * EDGE;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };

const sizeOf = (photo: HTMLImageElement) => ({ width: photo.naturalWidth, height: photo.naturalHeight });

async function cutOut(photo: HTMLImageElement, crop: Crop): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIDE;
  const draw = canvas.getContext("2d")!;
  const { left, top, side } = cropSquare(sizeOf(photo), crop);
  draw.fillStyle = "white"; // Behind a photo with holes.
  draw.fillRect(0, 0, AVATAR_SIDE, AVATAR_SIDE);
  draw.imageSmoothingQuality = "high";
  draw.drawImage(photo, left, top, side, side, 0, 0, AVATAR_SIDE, AVATAR_SIDE);
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.9));
  const webp = await encode("image/webp");
  // Safari cannot write WebP: it makes a PNG, which is much larger.
  const image = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!image) throw new Error("canvas is empty");
  return image;
}

function CropBox({ photo, crop, onChange }: { photo: HTMLImageElement; crop: Crop; onChange: (crop: Crop) => void }) {
  const t = useTexts();
  const at = useRef<{ x: number; y: number } | null>(null);
  const size = sizeOf(photo);
  const { left, top, side } = cropSquare(size, crop);
  const scale = CIRCLE / side;
  const drag = (dx: number, dy: number) => onChange(dragCrop(size, crop, dx, dy, CIRCLE));
  const onMove = (e: PointerEvent) => {
    if (!at.current) return;
    drag(e.clientX - at.current.x, e.clientY - at.current.y);
    at.current = { x: e.clientX, y: e.clientY };
  };
  return (
    <div
      role="group"
      aria-label={t.settings.popups.shownPart}
      tabIndex={0}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        at.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={onMove}
      onPointerUp={() => (at.current = null)}
      onPointerCancel={() => (at.current = null)}
      onKeyDown={(e) => {
        const by = ARROWS[e.key];
        if (!by) return;
        e.preventDefault();
        drag(...by);
      }}
      className="relative cursor-grab touch-none overflow-hidden rounded-xl bg-ink active:cursor-grabbing"
      style={{ width: BOX, height: BOX }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a file on this device */}
      <img
        src={photo.src}
        alt=""
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          left: EDGE - left * scale,
          top: EDGE - top * scale,
          width: size.width * scale,
          height: size.height * scale,
        }}
      />
      <span className="absolute inset-3 rounded-full border-2 border-paper shadow-[0_0_0_200px_color-mix(in_srgb,var(--shade)_50%,transparent)]" />
    </div>
  );
}

/** "Đổi ảnh đại diện": picks a photo of this device, then what of it shows in the circle. */
export function PhotoPopup({ me, onClose }: PopupProps) {
  const t = useTexts();
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [refused, setRefused] = useState(false);
  const [crop, setCrop] = useState(WHOLE);
  const [failed, setFailed] = useState<string>();
  const save = useSaveAvatar();

  useEffect(() => () => URL.revokeObjectURL(photo?.src ?? ""), [photo]);

  const open = async (file: File | undefined) => {
    if (!file) return;
    const next = new Image();
    const fits = PHOTO_TYPES.includes(file.type) && file.size <= PHOTO_MAX_BYTES;
    // It can also have the name of a photo and be something else.
    const readable = await new Promise<boolean>((done) => {
      next.onload = () => done(fits);
      next.onerror = () => done(false);
      next.src = URL.createObjectURL(file);
    });
    setRefused(!readable);
    setCrop(WHOLE);
    setFailed(undefined);
    if (!readable) URL.revokeObjectURL(next.src);
    setPhoto(readable ? next : undefined);
  };
  const send = async () => {
    if (!photo || save.isPending) return;
    try {
      await save.mutateAsync(await cutOut(photo, crop));
      onClose();
    } catch (error) {
      setFailed(errorText(t, error));
    }
  };

  const pick = () => input.current?.click();
  const file = (
    <input
      ref={input}
      type="file"
      hidden
      accept={PHOTO_TYPES.join(",")}
      onChange={(e) => {
        void open(e.target.files?.[0]);
        e.target.value = ""; // The same file can be picked again.
      }}
    />
  );
  if (!photo) {
    return (
      <Popup
        title={t.settings.photo}
        description={t.settings.photoSeen(me.partner?.displayName)}
        onClose={onClose}
        footer={
          <>
            <CancelButton />
            <Button size="popup" onClick={pick}>
              {t.settings.popups.choosePhoto}
            </Button>
          </>
        }
      >
        <div className="flex flex-col items-center gap-4 pt-1.5 pb-1">
          <Avatar name={me.displayName} src={me.avatarUrl} size={112} plain />
          <span role={refused ? "alert" : undefined} className={`text-[13px] ${refused ? "font-medium text-danger" : "text-ink-muted"}`}>
            {t.settings.popups.photoTypes}
          </span>
        </div>
        {file}
      </Popup>
    );
  }
  return (
    <Popup
      title={t.settings.popups.placePhoto}
      description={t.settings.popups.placePhotoWords}
      onClose={onClose}
      onSave={() => void send()}
      footer={
        <>
          <Button variant="secondary" size="popup" className="mr-auto" onClick={pick}>
            {t.settings.popups.chooseOther}
          </Button>
          <CancelButton />
          <Button type="submit" size="popup" disabled={save.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-[18px]">
        <CropBox photo={photo} crop={crop} onChange={setCrop} />
        <Slider
          label={t.settings.popups.zoom}
          min={100}
          max={300}
          value={Math.round(crop.zoom * 100)}
          unit="%"
          onChange={(zoom) => setCrop({ ...crop, zoom: zoom / 100 })}
        />
      </div>
      <ErrorLine>{failed}</ErrorLine>
      {file}
    </Popup>
  );
}
