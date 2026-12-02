export function Skeleton({ lines = 4, height = "2.5rem" }: { lines?: number; height?: string }) {
  return (
    <div className="skeleton_group" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} className="skeleton" style={{ height }} />
      ))}
    </div>
  );
}
