/** Files that "Đổi ảnh đại diện" takes. The browser crops them, so the server only gets a small square. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/** Side of the saved picture: sharp at 112 px on the screens with the most pixels. */
export const AVATAR_SIDE = 384;
/** As in the table `avatars`. */
export const AVATAR_MAX_BYTES = 300_000;

/** Tells by the first bytes, whatever the sender says it is. */
export function avatarType(bytes: Uint8Array): "image/webp" | "image/jpeg" | null {
  const text = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}
