import { accent_options, layout_options, type FormErrors, type SlideForm } from '../lib/slide_form';
import type { Accent, Layout } from '../lib/types';
import { SelectField, TextAreaField, TextField } from './fields';

interface SlideFormProps {
  form: SlideForm;
  errors: FormErrors;
  disabled?: boolean;
  onChange: (patch: Partial<SlideForm>) => void;
}

const body_labels: Record<Layout, string> = {
  cover: 'Details',
  product: 'Description',
  tips: 'Tips, One Per Line',
  note: 'Details',
};

export function SlideFormFields({ form, errors, disabled, onChange }: SlideFormProps) {
  return (
    <div className="form_grid">
      <div className="form_row">
        <SelectField<Layout> name="layout" label="Layout" value={form.layout} options={layout_options} onChange={(layout) => onChange({ layout })} disabled={disabled} />
        <SelectField<Accent> name="accent" label="Accent" value={form.accent} options={accent_options} onChange={(accent) => onChange({ accent })} disabled={disabled} />
      </div>
      <TextField name="title" label="Title" value={form.title} onChange={(title) => onChange({ title })} error={errors.title} max_length={80} disabled={disabled} />
      <TextField name="subtitle" label="Subtitle" value={form.subtitle} onChange={(subtitle) => onChange({ subtitle })} error={errors.subtitle} max_length={120} disabled={disabled} />
      <TextAreaField name="body" label={body_labels[form.layout]} value={form.body} onChange={(body) => onChange({ body })} error={errors.body} max_length={600} disabled={disabled} />
      {form.layout === 'product' ? (
        <div className="form_row form_row_three">
          <TextField name="temperature_c" label="Storage (°C)" value={form.temperature_c} onChange={(temperature_c) => onChange({ temperature_c })} error={errors.temperature_c} input_mode="numeric" disabled={disabled} />
          <TextField name="shelf_life_days" label="Shelf Life (Days)" value={form.shelf_life_days} onChange={(shelf_life_days) => onChange({ shelf_life_days })} error={errors.shelf_life_days} input_mode="numeric" disabled={disabled} />
          <TextField name="price_php" label="Price (PHP)" value={form.price_php} onChange={(price_php) => onChange({ price_php })} error={errors.price_php} input_mode="numeric" disabled={disabled} />
        </div>
      ) : null}
    </div>
  );
}
