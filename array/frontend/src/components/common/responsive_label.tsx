import { format_text } from "@/shared/utils/format_text";

export function ResponsiveLabel({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className="label_long">{format_text(long)}</span>
      <span className="label_short" aria-hidden="true">{format_text(short)}</span>
    </>
  );
}
