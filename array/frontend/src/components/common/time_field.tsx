"use client";
import { useId, useRef, useState } from "react";
import { Button } from "./button";
import { Icon } from "./icon";
import { Popover } from "./popover";
import { Row } from "./row";
import { build_time, display_time, parse_time, type TimeParts } from "@/shared/utils/calendar_utils";
import { format_text } from "@/shared/utils/format_text";

interface TimeFieldProps { label: string; value: string; onChange: (value: string) => void; error?: string; clearable?: boolean }

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

function Option({ selected, children, onClick }: { selected: boolean; children: React.ReactNode; onClick: () => void }) {
  return <button type="button" role="option" aria-selected={selected} className={`time_option ${selected ? "time_option_selected" : ""}`} onClick={onClick}>{children}</button>;
}

export function TimeField({ label, value, onChange, error, clearable = true }: TimeFieldProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, set_open] = useState(false);
  const filled = value !== "";
  const parts: TimeParts = parse_time(value) ?? { hour12: 12, minute: 0, pm: false };
  const error_id = `${id}_error`;
  const update = (next: Partial<TimeParts>) => onChange(build_time({ ...parts, ...next }));
  const close = () => { set_open(false); trigger.current?.focus(); };

  return (
    <div className={`text_field time_field ${error ? "text_field_invalid" : ""}`}>
      <div className="text_field_box">
        <button ref={trigger} id={id} type="button" className={`text_field_input field_trigger ${filled ? "" : "field_trigger_empty"}`} aria-haspopup="dialog" aria-expanded={open} aria-invalid={error ? true : undefined} aria-describedby={error_id} onClick={() => set_open((current) => !current)}>
          <span>{display_time(value) || "Select Time"}</span>
        </button>
        <label htmlFor={id} className="text_field_label">{format_text(label)}</label>
        <span className="text_field_action text_field_chevron" aria-hidden="true"><Icon name="clock" size={18} /></span>
      </div>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ?? ""}</p>
      <Popover open={open} anchor={trigger} label={label} onClose={() => set_open(false)}>
        <div className="time_picker">
          <Row justify="between" className="time_columns">
            <div className="time_column" role="listbox" aria-label="Hour">
              {HOURS.map((hour) => <Option key={hour} selected={filled && parts.hour12 === hour} onClick={() => update({ hour12: hour })}>{hour}</Option>)}
            </div>
            <div className="time_column" role="listbox" aria-label="Minute">
              {MINUTES.map((minute) => <Option key={minute} selected={filled && parts.minute === minute} onClick={() => update({ minute })}>{String(minute).padStart(2, "0")}</Option>)}
            </div>
            <div className="time_column" role="listbox" aria-label="Period">
              {[false, true].map((pm) => <Option key={String(pm)} selected={filled && parts.pm === pm} onClick={() => update({ pm })}>{pm ? "PM" : "AM"}</Option>)}
            </div>
          </Row>
          <Row justify="between" fill>
            {clearable && <Button variant="text" onClick={() => { onChange(""); close(); }}>Clear</Button>}
            <Button variant="primary" onClick={() => { if (!filled) update({}); close(); }}>Done</Button>
          </Row>
        </div>
      </Popover>
    </div>
  );
}
