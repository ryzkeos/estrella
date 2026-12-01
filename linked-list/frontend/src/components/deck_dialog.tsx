import { useRef, useState, type FormEvent } from 'react';
import { api, error_message } from '../lib/api';
import type { Deck, DeckPayload } from '../lib/types';
import { Button } from './button';
import { TextField } from './fields';
import { Modal } from './modal';

interface DeckDialogProps {
  deck?: Deck;
  onClose: () => void;
  onSaved: (payload: DeckPayload) => void;
}

export function DeckDialog({ deck, onClose, onSaved }: DeckDialogProps) {
  const [title, set_title] = useState(deck?.title ?? '');
  const [subtitle, set_subtitle] = useState(deck?.subtitle ?? '');
  const [category, set_category] = useState(deck?.category ?? '');
  const [errors, set_errors] = useState<{ title?: string; subtitle?: string; category?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (title.trim() === '') next.title = 'Title Is Required';
    else if (title.trim().length > 60) next.title = 'Title Must Be At Most 60 Characters';
    if (subtitle.trim().length > 120) next.subtitle = 'Subtitle Must Be At Most 120 Characters';
    if (category.trim().length > 40) next.category = 'Category Must Be At Most 40 Characters';
    set_errors(next);
    if (Object.keys(next).length > 0) {
      window.setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    set_busy(true);
    try {
      const input = { title: title.trim(), subtitle: subtitle.trim(), category: category.trim() };
      const payload = deck ? await api.update_deck(deck.id, input) : await api.create_deck(input);
      onSaved(payload);
    } catch (error) {
      set_errors({ form: error_message(error) });
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal
      title={deck ? 'Rename Presentation' : 'New Presentation'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="deck_form" loading={busy} loading_label="Saving...">
            {deck ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <form id="deck_form" ref={form} className="form_grid" onSubmit={submit} noValidate>
        {errors.form ? (
          <p className="form_error" role="alert">
            {errors.form}
          </p>
        ) : null}
        <TextField name="title" label="Title" value={title} onChange={set_title} error={errors.title} max_length={60} />
        <TextField name="subtitle" label="Subtitle" value={subtitle} onChange={set_subtitle} error={errors.subtitle} max_length={120} />
        <TextField name="category" label="Category" value={category} onChange={set_category} error={errors.category} max_length={40} hint="For Example Frozen Meats" />
      </form>
    </Modal>
  );
}
