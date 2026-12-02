import { HttpError, send_empty, send_json } from '../http_utils.js';
import { get_deck, insert_slide, move_slide, remove_slide, reverse_deck, traverse, update_slide, verify_deck } from '../linked_list.js';
import { delete_deck, find_slide, insert_deck, list_deck_summaries, update_deck_info } from '../queries.js';
import type { Router } from '../router.js';
import { check_deck_input, check_placement, check_slide_input, opt_int, parse_id } from '../validate.js';

function deck_payload(deck_id: number) {
  const deck = get_deck(deck_id);
  const slides = traverse(deck).map((slide, position) => ({ ...slide, position }));
  return { deck, slides, integrity: verify_deck(deck_id) };
}

export function register_deck_routes(router: Router): void {
  router.add('GET', '/api/decks', async ({ res }) => {
    send_json(res, 200, { decks: list_deck_summaries() });
  });

  router.add('POST', '/api/decks', async ({ res, body }) => {
    const input = check_deck_input(body);
    const deck = insert_deck(input.title, input.subtitle, input.category);
    send_json(res, 201, deck_payload(deck.id));
  });

  router.add('GET', '/api/decks/:id', async ({ res, params }) => {
    send_json(res, 200, deck_payload(parse_id(params.id, 'presentation')));
  });

  router.add('PATCH', '/api/decks/:id', async ({ res, params, body }) => {
    const deck_id = parse_id(params.id, 'presentation');
    get_deck(deck_id);
    const input = check_deck_input(body);
    update_deck_info(deck_id, input.title, input.subtitle, input.category);
    send_json(res, 200, deck_payload(deck_id));
  });

  router.add('DELETE', '/api/decks/:id', async ({ res, params }) => {
    const deck_id = parse_id(params.id, 'presentation');
    get_deck(deck_id);
    delete_deck(deck_id);
    send_empty(res);
  });

  router.add('POST', '/api/decks/:id/slides', async ({ res, params, body }) => {
    const deck_id = parse_id(params.id, 'presentation');
    const input = check_slide_input(body);
    const placement = check_placement(body.placement);
    const { slide, trace } = insert_slide(deck_id, input, placement);
    send_json(res, 201, { ...deck_payload(deck_id), trace, focus_id: slide?.id ?? null });
  });

  router.add('POST', '/api/decks/:id/reverse', async ({ res, params }) => {
    const deck_id = parse_id(params.id, 'presentation');
    const { trace } = reverse_deck(deck_id);
    send_json(res, 200, { ...deck_payload(deck_id), trace, focus_id: null });
  });

  router.add('PATCH', '/api/slides/:id', async ({ res, params, body }) => {
    const slide_id = parse_id(params.id, 'slide');
    const input = check_slide_input(body);
    const slide = update_slide(slide_id, input);
    send_json(res, 200, { ...deck_payload(slide.deck_id), trace: [], focus_id: slide.id });
  });

  router.add('POST', '/api/slides/:id/move', async ({ res, params, body }) => {
    const slide_id = parse_id(params.id, 'slide');
    const after_id = opt_int(body, 'after_id', 1, Number.MAX_SAFE_INTEGER);
    const existing = find_slide(slide_id);
    if (!existing) throw new HttpError(404, 'slide not found');
    const { trace } = move_slide(slide_id, after_id);
    send_json(res, 200, { ...deck_payload(existing.deck_id), trace, focus_id: slide_id });
  });

  router.add('DELETE', '/api/slides/:id', async ({ res, params }) => {
    const slide_id = parse_id(params.id, 'slide');
    const existing = find_slide(slide_id);
    if (!existing) throw new HttpError(404, 'slide not found');
    const { trace } = remove_slide(slide_id);
    send_json(res, 200, { ...deck_payload(existing.deck_id), trace, focus_id: null });
  });
}
