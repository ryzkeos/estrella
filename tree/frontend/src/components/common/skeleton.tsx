import styles from "./skeleton.module.css";

export function Skeleton({ height = "1rem", width = "100%" }: { height?: string; width?: string }) {
  return <span className={styles.skeleton} style={{ height, width }} aria-hidden="true" />;
}

export function SkeletonList({ rows = 5, height = "2.75rem", label = "Loading" }: { rows?: number; height?: string; label?: string }) {
  return (
    <div className={styles.stack} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} height={height} width={index % 3 === 2 ? "78%" : "100%"} />
      ))}
    </div>
  );
}
