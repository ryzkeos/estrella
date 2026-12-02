import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { Icon } from "./icon";
import { IconButton } from "./icon_button";
import { Popover } from "./popover";
import { Row } from "./row";
import { format_text } from "@/shared/utils/format_text";
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  display_date,
  month_grid,
  parse_iso_date,
  shift_days,
  shift_months,
  to_iso_date,
  today_parts,
  type DateParts,
} from "@/shared/utils/calendar_utils";

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  min_year?: number;
  max_year?: number;
  clearable?: boolean;
}

export function DateField({ label, value, onChange, error, min_year, max_year, clearable = true }: DateFieldProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, set_open] = useState(false);
  const selected = parse_iso_date(value);
  const today = today_parts();
  const [focus, set_focus] = useState<DateParts>(selected ?? today);
  const first_year = min_year ?? today.year - 100;
  const last_year = max_year ?? today.year + 10;
  const years = Array.from({ length: last_year - first_year + 1 }, (_, index) => first_year + index);
  if (!years.includes(focus.year)) years.push(focus.year);
  years.sort((a, b) => a - b);

  function toggle() {
    if (!open) set_focus(selected ?? today);
    set_open((current) => !current);
  }

  useEffect(() => {
    if (!open) return;
    window.requestAnimationFrame(() => {
      document.querySelector<HTMLButtonElement>(`.popover [data-date="${to_iso_date(focus)}"]`)?.focus();
    });
  }, [open, focus]);

  function pick(parts: DateParts) {
    onChange(to_iso_date(parts));
    set_open(false);
    trigger.current?.focus();
  }

  function on_grid_key(event: React.KeyboardEvent) {
    const moves: Record<string, () => DateParts> = {
      ArrowLeft: () => shift_days(focus, -1),
      ArrowRight: () => shift_days(focus, 1),
      ArrowUp: () => shift_days(focus, -7),
      ArrowDown: () => shift_days(focus, 7),
      PageUp: () => shift_months(focus, -1),
      PageDown: () => shift_months(focus, 1),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    set_focus(move());
  }

  const cells = month_grid(focus.year, focus.month);
  const error_id = `${id}_error`;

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
          onClick={toggle}
        >
          <span>{display_date(value) || "Select Date"}</span>
        </button>
        <label htmlFor={id} className="field_label">{format_text(label)}</label>
        <span className="field_action field_action_static" aria-hidden="true"><Icon name="calendar" size={18} /></span>
      </div>
      <p id={error_id} className="field_error" role={error ? "alert" : undefined}>{error ? format_text(error) : ""}</p>
      <Popover open={open} anchor={trigger} label={label} onClose={() => set_open(false)}>
        <div className="calendar">
          <Row justify="between" fill={false}>
            <IconButton icon="arrow_left" label="Previous Month" onClick={() => set_focus(shift_months(focus, -1))} />
            <Row justify="center" fill={false}>
              <span className="mini_select">
                <select aria-label="Month" value={focus.month} onChange={(event) => set_focus({ ...focus, month: Number(event.target.value), day: 1 })}>
                  {MONTH_NAMES.map((name, index) => <option key={name} value={index}>{name}</option>)}
                </select>
                <Icon name="chevron_down" size={14} />
              </span>
              <span className="mini_select">
                <select aria-label="Year" value={focus.year} onChange={(event) => set_focus({ ...focus, year: Number(event.target.value), day: 1 })}>
                  {years.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
                <Icon name="chevron_down" size={14} />
              </span>
            </Row>
            <IconButton icon="arrow_right" label="Next Month" onClick={() => set_focus(shift_months(focus, 1))} />
          </Row>
          <div className="calendar_grid" role="grid" onKeyDown={on_grid_key}>
            {WEEKDAY_NAMES.map((name) => <span key={name} className="calendar_weekday" role="columnheader">{name}</span>)}
            {cells.map((day, index) => {
              if (day === null) return <span key={`blank_${index}`} />;
              const parts = { year: focus.year, month: focus.month, day };
              const iso = to_iso_date(parts);
              const is_selected = value === iso;
              const is_today = iso === to_iso_date(today);
              const is_focus = iso === to_iso_date(focus);
              return (
                <button
                  key={iso}
                  type="button"
                  role="gridcell"
                  data-date={iso}
                  tabIndex={is_focus ? 0 : -1}
                  aria-selected={is_selected}
                  aria-label={`${MONTH_NAMES[focus.month]} ${day}, ${focus.year}`}
                  className={["calendar_day", is_selected ? "calendar_day_selected" : "", is_today ? "calendar_day_today" : ""].join(" ")}
                  onClick={() => pick(parts)}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <Row justify="between">
            {clearable ? <Button variant="text" onClick={() => { onChange(""); set_open(false); trigger.current?.focus(); }}>Clear</Button> : <span />}
            <Button variant="text" onClick={() => pick(today)}>Today</Button>
          </Row>
        </div>
      </Popover>
    </div>
  );
}
