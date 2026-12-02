export function Skeleton({ rows = 4, height = "3rem" }: { rows?: number; height?: string }) {
  return (
    <div className="skeleton_list" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="skeleton_row" style={{ height }} />
      ))}
    </div>
  );
}
