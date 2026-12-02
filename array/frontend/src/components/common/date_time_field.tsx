"use client";
import { DateField } from "./date_field";
import { Row } from "./row";
import { TimeField } from "./time_field";

interface DateTimeFieldProps { label: string; value: string; onChange: (value: string) => void; error?: string }

export function DateTimeField({ label, value, onChange, error }: DateTimeFieldProps) {
  const [date = "", time = ""] = value.split("T");
  const clock = time.slice(0, 5);
  return (
    <Row justify="between" className="date_time_row">
      <DateField label={`${label} Date`} value={date} error={error} onChange={(next) => onChange(next ? `${next}T${clock || "00:00"}` : "")} />
      <TimeField label={`${label} Time`} value={clock} clearable={false} onChange={(next) => onChange(date && next ? `${date}T${next}` : date ? `${date}T00:00` : "")} />
    </Row>
  );
}
