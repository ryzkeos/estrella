import { Select } from '../ui/select';
import { Switch } from '../ui/switch';
import { DAY_KEYS, DAY_LABELS } from '../../lib/format';
import type { DayHours, Hours } from '../../lib/types';

const TIME_OPTIONS = Array.from({ length: 49 }, (_, index) => {
  const minutes = index * 30;
  const text = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return { value: text, label: text };
});

interface HoursEditorProps {
  hours: Hours;
  on_change: (hours: Hours) => void;
}

export function HoursEditor({ hours, on_change }: HoursEditorProps) {
  const set_day = (day: (typeof DAY_KEYS)[number], value: DayHours) => on_change({ ...hours, [day]: value });

  const copy_monday = () => {
    const source = hours.mon ?? null;
    on_change(Object.fromEntries(DAY_KEYS.map(day => [day, source ? { ...source } : null])) as Hours);
  };

  return (
    <div className="hours-editor">
      <ul className="hours-list">
        {DAY_KEYS.map(day => {
          const value = hours[day];
          return (
            <li key={day} className="hours-row">
              <span className="hours-day">{DAY_LABELS[day]}</span>
              <Switch label={value ? 'Open' : 'Closed'} checked={Boolean(value)} on_change={checked => set_day(day, checked ? { open: '08:00', close: '20:00' } : null)} />
              {value ? (
                <div className="hours-times">
                  <Select label="Opens" compact value={value.open} options={TIME_OPTIONS} on_change={open => set_day(day, { ...value, open })} />
                  <Select label="Closes" compact value={value.close} options={TIME_OPTIONS} on_change={close => set_day(day, { ...value, close })} />
                </div>
              ) : (
                <span className="admin-muted hours-closed">Closed All Day</span>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className="btn btn-outline btn-sm" onClick={copy_monday}>
        Copy Monday to All Days
      </button>
    </div>
  );
}
