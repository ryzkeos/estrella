import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

const TONES: Record<string, { tone: string; icon: string }> = {
  available: { tone: "success", icon: "check" },
  held: { tone: "warning", icon: "timer" },
  taken: { tone: "info", icon: "seat" },
  blocked: { tone: "error", icon: "lock" },
  published: { tone: "success", icon: "check" },
  draft: { tone: "warning", icon: "edit" },
  cancelled: { tone: "error", icon: "close" },
  pending: { tone: "warning", icon: "timer" },
  paid: { tone: "success", icon: "check" },
  expired: { tone: "error", icon: "clock" },
  refunded: { tone: "info", icon: "arrow_left" },
  valid: { tone: "success", icon: "check" },
  used: { tone: "info", icon: "scan" },
  active: { tone: "success", icon: "check" },
  inactive: { tone: "error", icon: "close" },
};

const LABELS: Record<string, string> = { held: "Reserved", taken: "Sold", blocked: "Unavailable", valid: "Valid", used: "Checked In" };

export function StatusTag({ status }: { status: string }) {
  const meta = TONES[status] ?? { tone: "info", icon: "help" };
  return (
    <span className={`status_tag status_tag_${meta.tone}`}>
      <Icon name={meta.icon} size={14} />
      {LABELS[status] ?? format_text(status)}
    </span>
  );
}
