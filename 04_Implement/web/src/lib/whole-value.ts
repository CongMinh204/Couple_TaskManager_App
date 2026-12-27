import type { FocusEvent, MouseEvent } from "react";

/** For a field with a short number: a press selects all of it, so that the next key replaces it. */
export const wholeValue = {
  onFocus: (event: FocusEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    // An iPhone puts the caret where the finger was after the field has the focus.
    requestAnimationFrame(() => field.select());
  },
  onMouseUp: (event: MouseEvent) => event.preventDefault(),
};
