import "server-only";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { CountedLabelDto, LabelDto } from "@/server/dtos/task";
import { NotFoundError, ValidationError } from "@/shared/errors/app-errors";
import type { LabelRequest } from "@/shared/label-schema";

function rethrow(error: PostgrestError): never {
  if (error.code === "23505") throw new ValidationError({ name: "DUPLICATE" });
  if (error.code === "23514" || error.code === "22P02") throw new ValidationError({});
  throw error;
}

/** The owner's label set (SDD 4.2.5, UC-12–UC-14). Writes rely on RLS: own rows only. */
export class LabelService {
  constructor(private readonly db: SupabaseClient) {}

  async getLabels(ownerId: string): Promise<CountedLabelDto[]> {
    const { data, error } = await this.db
      .from("labels")
      .select("id, name, color, tasks(count)")
      .eq("owner_id", ownerId)
      .order("name")
      .returns<(LabelDto & { tasks: { count: number }[] })[]>();
    if (error) rethrow(error);
    return data.map(({ tasks, ...label }) => ({ ...label, taskCount: tasks[0]?.count ?? 0 }));
  }

  async createLabel(req: LabelRequest): Promise<LabelDto> {
    const { data, error } = await this.db.from("labels").insert(req).select("id, name, color").single();
    if (error) rethrow(error);
    return data;
  }

  /** UC-13. A label of someone else matches no row under RLS: NotFoundError. */
  async updateLabel(userId: string, id: string, req: LabelRequest): Promise<LabelDto> {
    const { data, error } = await this.db
      .from("labels")
      .update(req)
      .eq("id", id)
      .eq("owner_id", userId)
      .select("id, name, color")
      .maybeSingle();
    if (error) rethrow(error);
    if (!data) throw new NotFoundError();
    return data;
  }

  /** UC-14. Tasks keep existing without a label (D4). */
  async deleteLabel(userId: string, id: string): Promise<void> {
    const { data, error } = await this.db.from("labels").delete().eq("id", id).eq("owner_id", userId).select("id");
    if (error) rethrow(error);
    if (!data.length) throw new NotFoundError();
  }
}
