import { format_text } from "@/shared/utils/format_text";

export function StatCard({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "success" | "warning" | "error" | "info" }) {
  return (
    <div className={`stat_card stat_card_${tone}`}>
      <span className="stat_card_label">{format_text(label)}</span>
      <strong className="stat_card_value">{value}</strong>
    </div>
  );
}
