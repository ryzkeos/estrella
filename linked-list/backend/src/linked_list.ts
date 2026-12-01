import { transaction } from './database.js';
import { HttpError } from './http_utils.js';
import {
  delete_slide_row,
  find_deck,
  find_slide,
  insert_slide_row,
  list_deck_slide_rows,
  set_head,
  set_length,
  set_next,
  update_slide_row,
} from './queries.js';
import type { Deck, Integrity, Placement, Slide, SlideInput } from './types.js';

export interface Mutation {
  slide: Slide | null;
  trace: string[];
}

const ref = (id: number | null): string => (id === null ? 'null' : `#${id}`);

export function get_deck(deck_id: number): Deck {
  const deck = find_deck(deck_id);
  if (!deck) throw new HttpError(404, 'presentation not found');
  return deck;
}

function get_slide(slide_id: number): Slide {
  const slide = find_slide(slide_id);
  if (!slide) throw new HttpError(404, 'slide not found');
  return slide;
}

function index_by_id(deck_id: number): Map<number, Slide> {
  return new Map(list_deck_slide_rows(deck_id).map((slide) => [slide.id, slide]));
}

export function traverse(deck: Deck): Slide[] {
  const nodes = index_by_id(deck.id);
  const seen = new Set<number>();
  const ordered: Slide[] = [];
  let current_id = deck.head_id;
  while (current_id !== null) {
    if (seen.has(current_id)) throw new HttpError(500, 'the list loops back on itself');
    const node = nodes.get(current_id);
    if (!node) throw new HttpError(500, 'the list points to a missing slide');
    seen.add(current_id);
    ordered.push(node);
    current_id = node.next_id;
  }
  return ordered;
}

function walk_to_index(deck: Deck, index: number): { node: Slide; trace: string } {
  const nodes = index_by_id(deck.id);
  let current = deck.head_id === null ? undefined : nodes.get(deck.head_id);
  const path: string[] = [];
  for (let step = 0; current; step += 1) {
    path.push(ref(current.id));
    if (step === index) {
      return { node: current, trace: `walked ${step} hop${step === 1 ? '' : 's'}: ${path.join(' → ')}` };
    }
    current = current.next_id === null ? undefined : nodes.get(current.next_id);
  }
  throw new HttpError(500, 'the list is shorter than its recorded length');
}

function link_after(deck: Deck, node: Slide, target: Slide | null, trace: string[]): void {
  if (target === null) {
    set_next(node.id, deck.head_id);
    trace.push(`${ref(node.id)}.next = ${ref(deck.head_id)}`);
    set_head(deck.id, node.id);
    trace.push(`head = ${ref(node.id)}`);
    return;
  }
  const fresh_target = get_slide(target.id);
  set_next(node.id, fresh_target.next_id);
  trace.push(`${ref(node.id)}.next = ${ref(fresh_target.next_id)}`);
  set_next(fresh_target.id, node.id);
  trace.push(`${ref(fresh_target.id)}.next = ${ref(node.id)}`);
}

function unlink(deck: Deck, node: Slide, trace: string[]): void {
  const nodes = index_by_id(deck.id);
  let previous: Slide | null = null;
  let current = deck.head_id === null ? undefined : nodes.get(deck.head_id);
  let hops = 0;
  while (current && current.id !== node.id) {
    previous = current;
    current = current.next_id === null ? undefined : nodes.get(current.next_id);
    hops += 1;
  }
  if (!current) throw new HttpError(500, 'the slide is not reachable from the head');
  if (hops > 0) trace.push(`walked ${hops} hop${hops === 1 ? '' : 's'} to find the slide before ${ref(node.id)}`);
  if (previous === null) {
    set_head(deck.id, node.next_id);
    trace.push(`head = ${ref(node.next_id)}`);
  } else {
    set_next(previous.id, node.next_id);
    trace.push(`${ref(previous.id)}.next = ${ref(node.next_id)}`);
  }
  set_next(node.id, null);
}

export function insert_slide(deck_id: number, input: SlideInput, placement: Placement): Mutation {
  return transaction(() => {
    const deck = get_deck(deck_id);
    const trace: string[] = [];
    let target: Slide | null = null;

    if (placement.kind === 'tail' && deck.head_id !== null) {
      const walked = walk_to_index(deck, deck.length - 1);
      target = walked.node;
      trace.push(walked.trace);
    } else if (placement.kind === 'after') {
      const found = get_slide(placement.slide_id);
      if (found.deck_id !== deck.id) throw new HttpError(404, 'slide not found');
      target = found;
    } else if (placement.kind === 'index') {
      if (placement.index < 0 || placement.index > deck.length) {
        throw new HttpError(400, `index must be between 0 and ${deck.length}`);
      }
      if (placement.index > 0) {
        const walked = walk_to_index(deck, placement.index - 1);
        target = walked.node;
        trace.push(walked.trace);
      }
    }

    const node = insert_slide_row(deck.id, input);
    trace.push(`created ${ref(node.id)} with next = null`);
    link_after(deck, node, target, trace);
    set_length(deck.id, deck.length + 1);
    return { slide: get_slide(node.id), trace };
  });
}

export function remove_slide(slide_id: number): Mutation {
  return transaction(() => {
    const node = get_slide(slide_id);
    const deck = get_deck(node.deck_id);
    const trace: string[] = [];
    unlink(deck, node, trace);
    delete_slide_row(node.id);
    trace.push(`${ref(node.id)} freed`);
    set_length(deck.id, deck.length - 1);
    return { slide: null, trace };
  });
}

export function move_slide(slide_id: number, after_id: number | null): Mutation {
  return transaction(() => {
    const node = get_slide(slide_id);
    const deck = get_deck(node.deck_id);
    if (after_id === node.id) throw new HttpError(400, 'a slide cannot be moved after itself');
    let target: Slide | null = null;
    if (after_id !== null) {
      target = get_slide(after_id);
      if (target.deck_id !== deck.id) throw new HttpError(404, 'slide not found');
    }
    const already_there = target === null ? deck.head_id === node.id : target.next_id === node.id;
    if (already_there) return { slide: node, trace: ['the slide is already in that position'] };
    const trace: string[] = [];
    unlink(deck, node, trace);
    const fresh_deck = get_deck(deck.id);
    link_after(fresh_deck, get_slide(node.id), target, trace);
    set_length(deck.id, deck.length);
    return { slide: get_slide(node.id), trace };
  });
}

export function reverse_deck(deck_id: number): Mutation {
  return transaction(() => {
    const deck = get_deck(deck_id);
    const ordered = traverse(deck);
    if (ordered.length < 2) return { slide: null, trace: ['nothing to reverse'] };
    const trace: string[] = [];
    let previous: Slide | null = null;
    for (const node of ordered) {
      set_next(node.id, previous === null ? null : previous.id);
      trace.push(`${ref(node.id)}.next = ${ref(previous === null ? null : previous.id)}`);
      previous = node;
    }
    set_head(deck.id, previous!.id);
    trace.push(`head = ${ref(previous!.id)}`);
    set_length(deck.id, deck.length);
    return { slide: null, trace };
  });
}

export function update_slide(slide_id: number, input: SlideInput): Slide {
  get_slide(slide_id);
  update_slide_row(slide_id, input);
  return get_slide(slide_id);
}

export function verify_deck(deck_id: number): Integrity {
  const deck = get_deck(deck_id);
  const nodes = index_by_id(deck.id);
  const problems: string[] = [];
  const seen = new Set<number>();
  let current_id = deck.head_id;
  while (current_id !== null) {
    if (seen.has(current_id)) {
      problems.push(`the list loops back to ${ref(current_id)}`);
      break;
    }
    const node = nodes.get(current_id);
    if (!node) {
      problems.push(`${ref(current_id)} is missing`);
      break;
    }
    seen.add(current_id);
    current_id = node.next_id;
  }
  if (seen.size !== deck.length) problems.push(`length says ${deck.length} but the list has ${seen.size}`);
  const orphans = [...nodes.keys()].filter((id) => !seen.has(id));
  if (orphans.length > 0) problems.push(`unreachable slides: ${orphans.map(ref).join(', ')}`);
  const pointed = new Map<number, number>();
  for (const node of nodes.values()) {
    if (node.next_id !== null) pointed.set(node.next_id, (pointed.get(node.next_id) ?? 0) + 1);
  }
  for (const [id, count] of pointed) {
    if (count > 1) problems.push(`${ref(id)} is pointed to by ${count} slides`);
  }
  return { ok: problems.length === 0, problems };
}
