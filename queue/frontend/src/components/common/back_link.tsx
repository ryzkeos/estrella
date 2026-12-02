import Link from "next/link";
import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="button back_link">
      <Icon name="arrow_left" size={18} />
      <span className="button_label">{format_text(label)}</span>
    </Link>
  );
}
