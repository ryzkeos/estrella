import { bearingDeg, haversineM } from './geo.js';
import type { Mode, RoadGraph } from './roadGraph.js';

export type Maneuver = 'depart' | 'straight' | 'slight_left' | 'slight_right' | 'left' | 'right' | 'sharp_left' | 'sharp_right' | 'uturn' | 'arrive';

export interface Step {
  instruction: string;
  maneuver: Maneuver;
  distanceM: number;
  durationS: number;
  name: string;
  lat: number;
  lng: number;
}

const COMPASS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const compass = (bearing: number) => COMPASS[Math.round(bearing / 45) % 8];

function unnamedLabel(highway: string): string {
  if (highway === 'footway' || highway === 'pedestrian' || highway === 'cycleway') return 'the footpath';
  if (highway === 'path' || highway === 'track') return 'the path';
  if (highway === 'steps') return 'the steps';
  if (highway === 'service') return 'the service road';
  return 'the road';
}

function classify(delta: number): Maneuver {
  const size = Math.abs(delta);
  const right = delta > 0;
  if (size < 25) return 'straight';
  if (size < 60) return right ? 'slight_right' : 'slight_left';
  if (size < 135) return right ? 'right' : 'left';
  if (size < 170) return right ? 'sharp_right' : 'sharp_left';
  return 'uturn';
}

const VERB: Record<Maneuver, string> = {
  depart: 'Head', straight: 'Continue', slight_left: 'Bear left', slight_right: 'Bear right', left: 'Turn left',
  right: 'Turn right', sharp_left: 'Make a sharp left', sharp_right: 'Make a sharp right', uturn: 'Make a U-turn', arrive: 'Arrive',
};

export function buildSteps(graph: RoadGraph, mode: Mode, nodes: number[], edges: number[], destination: string): Step[] {
  const mg = graph.modes[mode];
  if (edges.length === 0) return [{ instruction: `Arrive at ${destination}`, maneuver: 'arrive', distanceM: 0, durationS: 0, name: '', lat: graph.lat[nodes[0]], lng: graph.lng[nodes[0]] }];

  interface Group { name: string; label: string; startIndex: number; distanceM: number; durationS: number }
  const groups: Group[] = [];
  edges.forEach((edge, i) => {
    const name = graph.names[mg.name[edge]];
    const label = name || unnamedLabel(graph.highways[mg.hw[edge]]);
    const last = groups[groups.length - 1];
    const sameRoad = last && (name ? last.name === name : !last.name && last.label === label);
    const tiny = last && !name && mg.len[edge] < 30 && last.distanceM >= 0;
    if (last && (sameRoad || tiny)) {
      last.distanceM += mg.len[edge];
      last.durationS += mg.time[edge];
    } else {
      groups.push({ name, label, startIndex: i, distanceM: mg.len[edge], durationS: mg.time[edge] });
    }
  });

  const pointAlong = (from: number, forward: boolean, meters: number): number => {
    let travelled = 0;
    let i = from;
    while (forward ? i < nodes.length - 1 : i > 0) {
      const next = forward ? i + 1 : i - 1;
      travelled += haversineM(graph.lat[nodes[i]], graph.lng[nodes[i]], graph.lat[nodes[next]], graph.lng[nodes[next]]);
      i = next;
      if (travelled >= meters) break;
    }
    return nodes[i];
  };
  const bearing = (a: number, b: number) => bearingDeg(graph.lat[a], graph.lng[a], graph.lat[b], graph.lng[b]);

  const steps: Step[] = groups.map((group, k) => {
    const at = nodes[group.startIndex];
    const out = bearing(at, pointAlong(group.startIndex, true, 30));
    let maneuver: Maneuver = 'depart';
    let instruction: string;
    if (k === 0) {
      instruction = `Head ${compass(out)}${group.name ? ` on ${group.name}` : ''}`;
    } else {
      const incoming = bearing(pointAlong(group.startIndex, false, 30), at);
      const delta = ((out - incoming + 540) % 360) - 180;
      maneuver = classify(delta);
      const target = group.name ? group.name : group.label;
      instruction = maneuver === 'straight' ? `Continue onto ${target}` : `${VERB[maneuver]} onto ${target}`;
    }
    return { instruction, maneuver, distanceM: group.distanceM, durationS: group.durationS, name: group.name, lat: graph.lat[at], lng: graph.lng[at] };
  });

  const end = nodes[nodes.length - 1];
  steps.push({ instruction: `Arrive at ${destination}`, maneuver: 'arrive', distanceM: 0, durationS: 0, name: '', lat: graph.lat[end], lng: graph.lng[end] });
  return steps;
}
