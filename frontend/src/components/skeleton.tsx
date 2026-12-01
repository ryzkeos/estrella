export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="card_grid" role="status" aria-label="Loading" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index}>
          <div className="skeleton skeleton_card" />
        </li>
      ))}
    </ul>
  );
}

export function DetailSkeleton() {
  return (
    <div className="skeleton_stack" role="status" aria-label="Loading" aria-busy="true">
      <div className="skeleton skeleton_line skeleton_line_short" />
      <div className="skeleton skeleton_title" />
      <div className="skeleton skeleton_card" />
    </div>
  );
}
