"use client";

import { useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Icon, type IconName } from "@/components/ui/icons";
import { Menu } from "@/components/ui/menu";
import { PALETTES, shownPalette } from "@/constants/palettes";
import { useSession, useSettings, useSignOut } from "@/hooks/use-account";
import { openSettings } from "@/hooks/use-settings-place";

const isMac = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/**
 * The menu behind the user's picture (boards "Bấm ảnh đại diện"): the way to Settings and to what is changed most.
 * `sidebar`: at the bottom of it, with the menu over the button.
 */
export function AccountMenu({ sidebar = false, className, children }: { sidebar?: boolean; className: string; children?: ReactNode }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const me = useSession().data;
  const palette = useSettings().data?.settings.palette;
  const signOut = useSignOut();

  const item = (icon: IconName, label: string, onClick: () => void, note?: string) => (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-3 rounded-[9px] px-3 text-left text-[14px] font-medium hover:bg-track"
    >
      <Icon name={icon} size={19} />
      <span className="min-w-0 flex-1 wrap-break-word">{label}</span>
      {note && <span className="text-[13px] font-normal text-ink-muted">{note}</span>}
    </button>
  );
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label="Mở menu tài khoản"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={signOut.isPending}
        onClick={() => setOpen(!open)}
        className={className}
      >
        {children ?? <Avatar name={me?.displayName ?? ""} src={me?.avatarUrl} size={36} />}
      </button>
      {open && me && (
        <Menu
          field={button}
          label="Tài khoản"
          look="rounded-2xl p-2"
          width={sidebar ? "w-[270px]" : "w-[254px]"}
          move={sidebar ? [3, 0] : [3, -6]}
          onClose={() => setOpen(false)}
        >
          <div className="truncate px-3 pt-1.5 pb-2 text-[13px] font-semibold text-ink-muted">{me.email}</div>
          {item("gear", "Cài đặt", () => openSettings(), sidebar ? (isMac() ? "⌘," : "Ctrl+,") : undefined)}
          {item("camera", "Đổi ảnh đại diện", () => openSettings("account", "photo"))}
          {me.partner
            ? item("heart", `Biệt danh của ${me.partner.ownName}`, () => openSettings("pairing", "nickname"))
            : item("people", "Ghép cặp", () => openSettings("pairing"))}
          {item("palette", "Bộ màu", () => openSettings("general"), palette && PALETTES[shownPalette(palette)].label)}
          <hr className="mx-3 my-1.5 border-hairline" />
          {item("signOut", "Đăng xuất", () => signOut.mutate())}
        </Menu>
      )}
    </>
  );
}
