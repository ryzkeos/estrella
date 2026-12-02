import { format_text } from "@/shared/utils/format_text";
import { Icon, type IconName } from "./icon";

type Tone = "success" | "warning" | "error" | "info" | "neutral";

const TONES: Record<string, { tone: Tone; icon: IconName }> = {
  waiting: { tone: "warning", icon: "clock" },
  serving: { tone: "success", icon: "megaphone" },
  done: { tone: "success", icon: "check" },
  skipped: { tone: "neutral", icon: "skip" },
  cancelled: { tone: "neutral", icon: "x" },
  open: { tone: "success", icon: "check" },
  break: { tone: "warning", icon: "clock" },
  closed: { tone: "neutral", icon: "x" },
  active: { tone: "success", icon: "check" },
  inactive: { tone: "neutral", icon: "x" },
  admin: { tone: "info", icon: "settings" },
  teller: { tone: "info", icon: "counter" },
  kiosk: { tone: "neutral", icon: "ticket" },
  staff: { tone: "info", icon: "user" },
};

export function StatusTag({ value, label }: { value: string; label?: string }) {
  const style = TONES[value] ?? { tone: "neutral" as Tone, icon: "info" as IconName };
  const text = format_text(label ?? value.replace(/_/g, " "));
  return (
    <span className={`status_tag status_tag_${style.tone}`}>
      <Icon name={style.icon} size={14} />
      <span>{text}</span>
    </span>
  );
}
