import { useId, useRef, useState } from "react";
import { Button } from "./button";
import { Icon } from "./icon";
import { Popover } from "./popover";
import { Row } from "./row";
import { build_time, display_time, parse_time, type TimeParts } from "@/shared/utils/calendar_utils";
import { format_text } from "@/shared/utils/format_text";

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  clearable?: boolean;
}

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

export function TimeField({ label, value, onChange, error, clearable = false }: TimeFieldProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, set_open] = useState(false);
  const parts: TimeParts = parse_time(value) ?? { hour12: 12, minute: 0, pm: false };
  const error_id = `${id}_error`;

  function update(next: Partial<TimeParts>) {
    onChange(build_time({ ...parts, ...next }));
  }

  return (
    <div className="field">
      <div className="field_box">
        <button
          ref={trigger}
          id={id}
          type="button"
          className={["field_input", "field_input_icon", "field_trigger", value ? "" : "field_trigger_empty"].join(" ")}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-invalid={error ? true : undefined}
          aria-describedby={error_id}
          onClick={() => set_open((current) => !current)}
        >
          <span>{display_time(value) || "Select Time"}</span>
        </button>
        <label htmlFor={id} className="field_label">{format_text(label)}</label>
        <span className="field_action field_action_static" aria-hidden="true"><Icon name="clock" size={18} /></span>
      </div>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ? format_text(error) : ""}</p>
      <Popover open={open} anchor={trigger} label={label} onClose={() => set_open(false)}>
        <div className="time_picker">
          <Row justify="between" className="time_columns">
            <div className="time_column" role="listbox" aria-label="Hour">
              {HOURS.map((hour) => (
                <button key={hour} type="button" role="option" aria-selected={value !== "" && parts.hour12 === hour} className={["time_option", value !== "" && parts.hour12 === hour ? "time_option_selected" : ""].join(" ")} onClick={() => update({ hour12: hour })}>{hour}</button>
              ))}
            </div>
            <div className="time_column" role="listbox" aria-label="Minute">
              {MINUTES.map((minute) => (
                <button key={minute} type="button" role="option" aria-selected={value !== "" && parts.minute === minute} className={["time_option", value !== "" && parts.minute === minute ? "time_option_selected" : ""].join(" ")} onClick={() => update({ minute })}>{String(minute).padStart(2, "0")}</button>
              ))}
            </div>
            <div className="time_column" role="listbox" aria-label="Period">
              {[false, true].map((pm) => (
                <button key={String(pm)} type="button" role="option" aria-selected={value !== "" && parts.pm === pm} className={["time_option", value !== "" && parts.pm === pm ? "time_option_selected" : ""].join(" ")} onClick={() => update({ pm })}>{pm ? "PM" : "AM"}</button>
              ))}
            </div>
          </Row>
          <Row justify="between">
            {clearable ? <Button variant="text" onClick={() => { onChange(""); set_open(false); }}>Clear</Button> : <span />}
            <Button variant="primary" onClick={() => { if (!value) update({}); set_open(false); trigger.current?.focus(); }}>Done</Button>
          </Row>
        </div>
      </Popover>
    </div>
  );
}
