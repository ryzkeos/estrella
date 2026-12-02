import { useRef, useState, type FormEvent } from 'react';
import { api, error_message } from '../lib/api';
import { accent_options, layout_options } from '../lib/slide_form';
import type { Accent, Deck, Layout, MutationPayload, Placement } from '../lib/types';
import { Button } from './button';
import { SelectField, TextField } from './fields';
import { Modal } from './modal';

type Where = 'tail' | 'head' | 'after' | 'index';

interface AddSlideDialogProps {
  deck: Deck;
  selected_id: number | null;
  selected_title: string | null;
  onClose: () => void;
  onAdded: (payload: MutationPayload) => void;
}

export function AddSlideDialog({ deck, selected_id, selected_title, onClose, onAdded }: AddSlideDialogProps) {
  const [title, set_title] = useState('');
  const [layout, set_layout] = useState<Layout>('product');
  const [accent, set_accent] = useState<Accent>('ice');
  const [where, set_where] = useState<Where>('tail');
  const [index_text, set_index_text] = useState(String(deck.length));
  const [errors, set_errors] = useState<{ title?: string; index?: string; form?: string }>({});
  const [busy, set_busy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const where_options: { value: Where; label: string; disabled?: boolean }[] = [
    { value: 'tail', label: 'At The Tail (End Of The List)' },
    { value: 'head', label: 'At The Head (Start Of The List)' },
    { value: 'after', label: selected_title ? `After "${selected_title}"` : 'After The Selected Slide (Select One First)', disabled: selected_id === null },
    { value: 'index', label: 'At A Position Number' },
  ];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (title.trim() === '') next.title = 'Title Is Required';
    else if (title.trim().length > 80) next.title = 'Title Must Be At Most 80 Characters';
    let placement: Placement = { kind: 'tail' };
    if (where === 'head') placement = { kind: 'head' };
    else if (where === 'after' && selected_id !== null) placement = { kind: 'after', slide_id: selected_id };
    else if (where === 'index') {
      const text = index_text.trim();
      if (!/^\d+$/.test(text) || Number(text) > deck.length) next.index = `Position Must Be A Whole Number From 0 To ${deck.length}`;
      else placement = { kind: 'index', index: Number(text) };
    }
    set_errors(next);
    if (Object.keys(next).length > 0) {
      window.setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    set_busy(true);
    try {
      const payload = await api.add_slide(
        deck.id,
        {
          layout,
          accent,
          title: title.trim(),
          subtitle: '',
          body: '',
          temperature_c: layout === 'product' ? -18 : null,
          shelf_life_days: null,
          price_php: null,
        },
        placement,
      );
      onAdded(payload);
    } catch (error) {
      set_errors({ form: error_message(error) });
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal
      title="Add Slide"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="add_slide_form" icon="plus" loading={busy} loading_label="Adding...">
            Add Slide
          </Button>
        </>
      }
    >
      <form id="add_slide_form" ref={form} className="form_grid" onSubmit={submit} noValidate>
        {errors.form ? (
          <p className="form_error" role="alert">
            {errors.form}
          </p>
        ) : null}
        <TextField name="title" label="Title" value={title} onChange={set_title} error={errors.title} max_length={80} />
        <div className="form_row">
          <SelectField<Layout> name="layout" label="Layout" value={layout} options={layout_options} onChange={set_layout} />
          <SelectField<Accent> name="accent" label="Accent" value={accent} options={accent_options} onChange={set_accent} />
        </div>
        <SelectField<Where> name="where" label="Insert" value={where} options={where_options} onChange={set_where} />
        {where === 'index' ? (
          <TextField
            name="index"
            label="Position Number"
            value={index_text}
            onChange={set_index_text}
            error={errors.index}
            input_mode="numeric"
            hint={`0 Is The Head. ${deck.length} Is The Tail.`}
          />
        ) : null}
      </form>
    </Modal>
  );
}
