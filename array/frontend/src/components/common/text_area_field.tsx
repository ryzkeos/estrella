"use client";
import { useId, type TextareaHTMLAttributes } from "react";
import { format_text } from "@/shared/utils/format_text";

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "placeholder"> {
  label: string; value: string; onChange: (value: string) => void; error?: string;
}

export function TextAreaField({ label, value, onChange, error, className, rows = 4, ...rest }: TextAreaFieldProps) {
  const id = useId();
  const error_id = `${id}_error`;
  return (
    <div className={`text_field text_area_field ${error ? "text_field_invalid" : ""} ${className ?? ""}`}>
      <div className="text_field_box">
        <textarea {...rest} id={id} rows={rows} className="text_field_input text_area_input" value={value} placeholder=" " onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? error_id : undefined} />
        <label className="text_field_label" htmlFor={id}>{format_text(label)}</label>
      </div>
      <p className="field_error" id={error_id} role={error ? "alert" : undefined}>{error ?? ""}</p>
    </div>
  );
}
