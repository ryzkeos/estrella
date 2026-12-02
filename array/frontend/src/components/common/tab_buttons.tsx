import { Button } from "./button";
import { Row } from "./row";

export interface TabItem { value: string; label: string }

export function TabButtons({ items, value, onChange, label }: { items: TabItem[]; value: string; onChange: (value: string) => void; label: string }) {
  return (
    <Row justify="between" fill wrap role="group" aria-label={label} className="tab_buttons">
      {items.map((item) => (
        <Button key={item.value} variant={item.value === value ? "primary" : "secondary"} aria-pressed={item.value === value} onClick={() => onChange(item.value)}>{item.label}</Button>
      ))}
    </Row>
  );
}
