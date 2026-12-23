import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AVATAR_MAX_BYTES, avatarType } from "@/shared/avatar";
import { NotFoundError, ValidationError } from "@/shared/errors/app-errors";

/** Address of a person's picture. A new picture has a new address, so the old one can be cached for good. */
export const avatarUrl = (userId: string, updatedAt: string) => `/api/avatars/${userId}?v=${Date.parse(updatedAt)}`;

/** The pictures people upload. RLS: the owner writes, the partner also reads. */
export class AvatarService {
  constructor(private readonly db: SupabaseClient) {}

  async read(userId: string): Promise<{ type: string; bytes: Buffer<ArrayBuffer> }> {
    const { data, error } = await this.db
      .from("avatars")
      .select("mime_type, image")
      .eq("user_id", userId)
      .maybeSingle<{ mime_type: string; image: string }>();
    if (error) throw error;
    if (!data) throw new NotFoundError();
    return { type: data.mime_type, bytes: Buffer.from(data.image.slice("\\x".length), "hex") };
  }

  /** Adds the caller's picture or replaces it. */
  async save(bytes: Buffer): Promise<void> {
    const type = avatarType(bytes);
    if (!type || bytes.length > AVATAR_MAX_BYTES) throw new ValidationError({ image: "INVALID" });
    const { error } = await this.db
      .from("avatars")
      .upsert({ mime_type: type, image: `\\x${bytes.toString("hex")}` }, { onConflict: "user_id" });
    if (error) throw error;
  }
}
