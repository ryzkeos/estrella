const CELLS = 10;
const TAKEN = new Set([1, 4, 5, 8]);

export function ArrayStrip({ label = "slots" }: { label?: string }) {
  return (
    <div className="array_strip" role="img" aria-label={`An array named ${label} with ten indexes, some of them taken`}>
      {Array.from({ length: CELLS }, (_, index) => (
        <span key={index} className={`array_cell ${TAKEN.has(index) ? "array_cell_taken" : ""}`}>
          <b>{TAKEN.has(index) ? "x" : ""}</b>
          <i>{index}</i>
        </span>
      ))}
    </div>
  );
}
