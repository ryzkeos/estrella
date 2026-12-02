import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import './setup.js';

const { db } = await import('../src/database.js');
const list = await import('../src/linked_list.js');
const { insert_deck, set_next } = await import('../src/queries.js');
import type { SlideInput } from '../src/types.js';

function input(title: string): SlideInput {
  return {
    layout: 'note',
    accent: 'ice',
    title,
    subtitle: '',
    body: '',
    temperature_c: null,
    shelf_life_days: null,
    price_php: null,
  };
}

function ids(deck_id: number): number[] {
  return list.traverse(list.get_deck(deck_id)).map((slide) => slide.id);
}

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

beforeEach(() => {
  db.exec('DELETE FROM slides; DELETE FROM decks; DELETE FROM sqlite_sequence;');
});

describe('insert', () => {
  test('first slide becomes the head and points to null', () => {
    const deck = insert_deck('Hotdog', '', '');
    const { slide } = list.insert_slide(deck.id, input('a'), { kind: 'tail' });
    assert.equal(list.get_deck(deck.id).head_id, slide!.id);
    assert.equal(slide!.next_id, null);
    assert.equal(list.get_deck(deck.id).length, 1);
  });

  test('head, tail, after and index land where they should', () => {
    const deck = insert_deck('Hotdog', '', '');
    const b = list.insert_slide(deck.id, input('b'), { kind: 'tail' }).slide!;
    const a = list.insert_slide(deck.id, input('a'), { kind: 'head' }).slide!;
    const d = list.insert_slide(deck.id, input('d'), { kind: 'tail' }).slide!;
    const c = list.insert_slide(deck.id, input('c'), { kind: 'after', slide_id: b.id }).slide!;
    const z = list.insert_slide(deck.id, input('z'), { kind: 'index', index: 2 }).slide!;
    assert.deepEqual(ids(deck.id), [a.id, b.id, z.id, c.id, d.id]);
    assert.ok(list.verify_deck(deck.id).ok);
  });

  test('insert at index equal to the length appends', () => {
    const deck = insert_deck('Hotdog', '', '');
    const a = list.insert_slide(deck.id, input('a'), { kind: 'index', index: 0 }).slide!;
    const b = list.insert_slide(deck.id, input('b'), { kind: 'index', index: 1 }).slide!;
    assert.deepEqual(ids(deck.id), [a.id, b.id]);
  });

  test('rejects an index past the end and a slide from another list', () => {
    const deck = insert_deck('Hotdog', '', '');
    const other = insert_deck('Nuggets', '', '');
    const foreign = list.insert_slide(other.id, input('x'), { kind: 'tail' }).slide!;
    assert.throws(() => list.insert_slide(deck.id, input('a'), { kind: 'index', index: 1 }), /index must be between/);
    assert.throws(() => list.insert_slide(deck.id, input('a'), { kind: 'after', slide_id: foreign.id }), /not found/);
    assert.equal(list.get_deck(deck.id).length, 0);
  });

  test('the trace names the pointers that changed', () => {
    const deck = insert_deck('Hotdog', '', '');
    const a = list.insert_slide(deck.id, input('a'), { kind: 'tail' }).slide!;
    const { slide, trace } = list.insert_slide(deck.id, input('b'), { kind: 'tail' });
    assert.ok(trace.some((line) => line.startsWith('walked 0 hops')));
    assert.ok(trace.includes(`#${a.id}.next = #${slide!.id}`));
  });
});

describe('remove', () => {
  test('removes the head, a middle node and the tail', () => {
    const deck = insert_deck('Hotdog', '', '');
    const nodes = ['a', 'b', 'c', 'd'].map((title) => list.insert_slide(deck.id, input(title), { kind: 'tail' }).slide!);
    list.remove_slide(nodes[1]!.id);
    assert.deepEqual(ids(deck.id), [nodes[0]!.id, nodes[2]!.id, nodes[3]!.id]);
    list.remove_slide(nodes[0]!.id);
    assert.equal(list.get_deck(deck.id).head_id, nodes[2]!.id);
    list.remove_slide(nodes[3]!.id);
    assert.deepEqual(ids(deck.id), [nodes[2]!.id]);
    list.remove_slide(nodes[2]!.id);
    assert.equal(list.get_deck(deck.id).head_id, null);
    assert.equal(list.get_deck(deck.id).length, 0);
    assert.ok(list.verify_deck(deck.id).ok);
  });

  test('a missing slide is a 404', () => {
    assert.throws(() => list.remove_slide(999), /not found/);
  });
});

describe('move and reverse', () => {
  test('moves a slide to the head and after another slide', () => {
    const deck = insert_deck('Hotdog', '', '');
    const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((title) => list.insert_slide(deck.id, input(title), { kind: 'tail' }).slide!.id) as [number, number, number, number];
    list.move_slide(d, null);
    assert.deepEqual(ids(deck.id), [d, a, b, c]);
    list.move_slide(d, b);
    assert.deepEqual(ids(deck.id), [a, b, d, c]);
    list.move_slide(a, c);
    assert.deepEqual(ids(deck.id), [b, d, c, a]);
    assert.ok(list.verify_deck(deck.id).ok);
  });

  test('moving next to the current spot changes nothing and moving after itself fails', () => {
    const deck = insert_deck('Hotdog', '', '');
    const a = list.insert_slide(deck.id, input('a'), { kind: 'tail' }).slide!;
    const b = list.insert_slide(deck.id, input('b'), { kind: 'tail' }).slide!;
    assert.deepEqual(list.move_slide(b.id, a.id).trace, ['the slide is already in that position']);
    assert.throws(() => list.move_slide(a.id, a.id), /itself/);
  });

  test('reverse flips the order and a second reverse restores it', () => {
    const deck = insert_deck('Hotdog', '', '');
    const nodes = ['a', 'b', 'c', 'd', 'e'].map((title) => list.insert_slide(deck.id, input(title), { kind: 'tail' }).slide!.id);
    list.reverse_deck(deck.id);
    assert.deepEqual(ids(deck.id), [...nodes].reverse());
    list.reverse_deck(deck.id);
    assert.deepEqual(ids(deck.id), nodes);
    assert.ok(list.verify_deck(deck.id).ok);
  });

  test('reverse on a list with fewer than two nodes does nothing', () => {
    const deck = insert_deck('Hotdog', '', '');
    assert.deepEqual(list.reverse_deck(deck.id).trace, ['nothing to reverse']);
    list.insert_slide(deck.id, input('a'), { kind: 'tail' });
    assert.deepEqual(list.reverse_deck(deck.id).trace, ['nothing to reverse']);
  });
});

describe('integrity', () => {
  test('detects a loop, an orphan and a wrong length', () => {
    const deck = insert_deck('Hotdog', '', '');
    const a = list.insert_slide(deck.id, input('a'), { kind: 'tail' }).slide!;
    const b = list.insert_slide(deck.id, input('b'), { kind: 'tail' }).slide!;
    set_next(b.id, a.id);
    const loop = list.verify_deck(deck.id);
    assert.equal(loop.ok, false);
    assert.ok(loop.problems.some((problem) => problem.includes('loops back')));
    assert.throws(() => list.traverse(list.get_deck(deck.id)), /loops back/);
    set_next(b.id, null);
    set_next(a.id, null);
    const orphan = list.verify_deck(deck.id);
    assert.ok(orphan.problems.some((problem) => problem.includes('unreachable')));
    assert.ok(orphan.problems.some((problem) => problem.includes('length says 2')));
  });
});

describe('random operations match a plain array', () => {
  for (const seed of [1, 7, 42, 2026]) {
    test(`seed ${seed}`, () => {
      const random = mulberry32(seed);
      const deck = insert_deck('Model', '', '');
      const other = insert_deck('Other', '', '');
      list.insert_slide(other.id, input('other'), { kind: 'tail' });
      const model: number[] = [];
      const pick = (max: number) => Math.floor(random() * max);

      for (let step = 0; step < 300; step += 1) {
        const roll = random();
        if (model.length === 0 || roll < 0.4) {
          const where = pick(4);
          if (where === 0) {
            model.unshift(list.insert_slide(deck.id, input(`n${step}`), { kind: 'head' }).slide!.id);
          } else if (where === 1) {
            model.push(list.insert_slide(deck.id, input(`n${step}`), { kind: 'tail' }).slide!.id);
          } else if (where === 2 && model.length > 0) {
            const at = pick(model.length);
            const created = list.insert_slide(deck.id, input(`n${step}`), { kind: 'after', slide_id: model[at]! }).slide!.id;
            model.splice(at + 1, 0, created);
          } else {
            const index = pick(model.length + 1);
            const created = list.insert_slide(deck.id, input(`n${step}`), { kind: 'index', index }).slide!.id;
            model.splice(index, 0, created);
          }
        } else if (roll < 0.62) {
          const at = pick(model.length);
          list.remove_slide(model[at]!);
          model.splice(at, 1);
        } else if (roll < 0.9) {
          const from = pick(model.length);
          const moved = model[from]!;
          const choices = model.filter((id) => id !== moved);
          const target = random() < 0.2 || choices.length === 0 ? null : choices[pick(choices.length)]!;
          list.move_slide(moved, target);
          model.splice(from, 1);
          model.splice(target === null ? 0 : model.indexOf(target) + 1, 0, moved);
        } else {
          list.reverse_deck(deck.id);
          model.reverse();
        }
        assert.deepEqual(ids(deck.id), model, `step ${step}`);
        assert.equal(list.get_deck(deck.id).length, model.length);
        const check = list.verify_deck(deck.id);
        assert.ok(check.ok, check.problems.join('; '));
      }
      assert.deepEqual(ids(other.id).length, 1);
    });
  }
});
