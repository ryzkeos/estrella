import { format_text } from "@/shared/utils/format_text";

interface BarChartProps {
  data: { label: string; value: number; sub?: number }[];
  label: string;
  every?: number;
}

export function BarChart({ data, label, every = 1 }: BarChartProps) {
  const max = Math.max(...data.map((item) => item.value), 1);
  return (
    <div className="bar_chart" role="img" aria-label={format_text(label)}>
      {data.map((item, index) => (
        <div key={`${item.label}_${index}`} className="bar_col" title={`${item.label}: ${item.value}`}>
          <span className="bar_value">{item.value > 0 ? item.value : ""}</span>
          <span className="bar_track"><span className="bar_fill" style={{ height: `${(item.value / max) * 100}%` }} /></span>
          <span className="bar_label">{index % every === 0 ? item.label : ""}</span>
        </div>
      ))}
    </div>
  );
}
