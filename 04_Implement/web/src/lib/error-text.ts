import { message, MESSAGES, type MessageCode } from "@/constants/messages";
import { ApiClientError } from "@/services/api-client";

/** What to tell about a change that was not saved: the server's message, or that it needs the network. */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiClientError)) return message("MSG04");
  const { code } = error.error;
  return code in MESSAGES ? message(code as MessageCode) : "Có lỗi xảy ra. Vui lòng thử lại.";
}
