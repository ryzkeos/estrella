const NODES: [number, number][] = [
  [40, 60], [120, 30], [210, 80], [300, 40], [380, 100],
  [70, 150], [160, 130], [250, 170], [340, 150], [420, 200],
  [30, 250], [110, 230], [200, 270], [290, 250], [380, 290],
  [60, 340], [150, 330], [240, 360], [330, 340], [410, 380],
];

const EDGES: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9], [10, 11], [11, 12], [12, 13], [13, 14], [15, 16], [16, 17], [17, 18], [18, 19],
  [0, 5], [5, 10], [10, 15], [1, 6], [6, 11], [11, 16], [2, 7], [7, 12], [12, 17], [3, 8], [8, 13], [13, 18], [4, 9], [9, 14], [14, 19],
  [0, 6], [7, 13], [12, 18],
];

const ROUTE = [15, 16, 11, 6, 7, 8, 3];

export function GraphArt() {
  return (
    <svg className="graph-art" viewBox="0 0 450 420" role="img" aria-label="A road network with the shortest route to a store highlighted" preserveAspectRatio="xMidYMid slice">
      <g className="graph-edges">
        {EDGES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />
        ))}
      </g>
      <polyline className="graph-route" points={ROUTE.map(index => NODES[index].join(',')).join(' ')} />
      <g className="graph-nodes">
        {NODES.map(([x, y], index) => (
          <circle key={index} cx={x} cy={y} r={ROUTE.includes(index) ? 6 : 4} className={ROUTE.includes(index) ? 'graph-node-route' : ''} />
        ))}
      </g>
      <circle className="graph-store" cx={NODES[3][0]} cy={NODES[3][1]} r="13" />
      <path className="graph-flake" d="M300 33v14M293 40h14M295 35l10 10M305 35l-10 10" />
    </svg>
  );
}
