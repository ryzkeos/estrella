import { format_text } from "@/shared/utils/format_text";
import { format_value } from "@/shared/utils/formatters";

export function DetailList({ items }: { items: [string, string | null | undefined][] }) {
  return (
    <dl className="detail_list">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{format_text(label)}</dt>
          <dd title={value ?? undefined}>{format_value(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
