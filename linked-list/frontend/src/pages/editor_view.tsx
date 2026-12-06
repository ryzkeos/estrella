import { useEffect, useMemo, useState } from 'react';
import { AddSlideDialog } from '../components/add_slide_dialog';
import { Button, IconButton } from '../components/button';
import { DeckDialog } from '../components/deck_dialog';
import { Icon } from '../components/icons';
import { NodeChain } from '../components/node_chain';
import { PointerLog } from '../components/pointer_log';
import { SlideFormFields } from '../components/slide_form';
import { SlideStage } from '../components/slide_stage';
import { ChainSkeleton, Skeleton, StatePanel } from '../components/state_panel';
import { use_auth } from '../context/auth_context';
import { use_ui } from '../context/ui_context';
import { use_workspace } from '../context/workspace_context';
import { api, error_message } from '../lib/api';
import { address, plural } from '../lib/format';
import { use_router } from '../lib/router';
import { body_from_form, form_from_slide, preview_from_form, same_form, validate_form, type FormErrors, type SlideForm } from '../lib/slide_form';
import type { DeckPayload, MutationPayload } from '../lib/types';

function EditorReady({ payload }: { payload: DeckPayload }) {
  const { apply_deck, reload_decks } = use_workspace();
  const { is_admin } = use_auth();
  const { notify, confirm } = use_ui();
  const { navigate } = use_router();
  const { deck, slides, integrity } = payload;

  const [selected_id, set_selected_id] = useState<number | null>(null);
  const [flash_id, set_flash_id] = useState<number | null>(null);
  const [editing, set_editing] = useState(false);
  const [form, set_form] = useState<SlideForm | null>(null);
  const [errors, set_errors] = useState<FormErrors>({});
  const [busy, set_busy] = useState<string | null>(null);
  const [trace, set_trace] = useState<string[]>([]);
  const [trace_label, set_trace_label] = useState('');
  const [adding, set_adding] = useState(false);
  const [renaming, set_renaming] = useState(false);

  const index = slides.findIndex((slide) => slide.id === selected_id);
  const selected = index === -1 ? null : slides[index]!;
  const original = useMemo(() => (selected ? form_from_slide(selected) : null), [selected]);
  const dirty = Boolean(editing && form && original && !same_form(form, original));

  useEffect(() => {
    if (selected_id !== null && !slides.some((slide) => slide.id === selected_id)) {
      set_selected_id(null);
      set_editing(false);
      set_form(null);
    }
  }, [slides, selected_id]);

  useEffect(() => {
    if (flash_id === null) return;
    const timer = window.setTimeout(() => set_flash_id(null), 1200);
    return () => window.clearTimeout(timer);
  }, [flash_id]);

  const choose = async (id: number) => {
    if (id === selected_id) return;
    if (dirty) {
      const discard = await confirm({
        title: 'Discard Changes?',
        message: 'The slide you are editing has unsaved changes. Switching slides will discard them.',
        confirm_label: 'Discard',
        danger: true,
      });
      if (!discard) return;
    }
    set_selected_id(id);
    set_editing(false);
    set_form(null);
    set_errors({});
  };

  const show_result = (result: MutationPayload, label: string) => {
    apply_deck(result);
    set_trace(result.trace);
    set_trace_label(label);
    if (result.focus_id !== null) set_flash_id(result.focus_id);
  };

  const run = async (name: string, work: () => Promise<void>) => {
    if (busy) return;
    set_busy(name);
    try {
      await work();
    } catch (error) {
      notify('error', error_message(error));
    } finally {
      set_busy(null);
    }
  };

  const start_edit = () => {
    if (!selected) return;
    set_form(form_from_slide(selected));
    set_errors({});
    set_editing(true);
  };

  const save = () =>
    run('save', async () => {
      if (!selected || !form) return;
      const found = validate_form(form);
      set_errors(found);
      if (Object.keys(found).length > 0) {
        window.setTimeout(() => document.querySelector<HTMLElement>('.editor_form [aria-invalid="true"]')?.focus(), 0);
        return;
      }
      const result = await api.update_slide(selected.id, body_from_form(form));
      show_result(result, `Edited ${address(selected.id)}`);
      set_editing(false);
      set_form(null);
      notify('success', 'Slide Saved');
    });

  const remove = async () => {
    if (!selected) return;
    const target = selected;
    const approved = await confirm({
      title: 'Delete Slide?',
      message: `"${target.title}" will be removed from this presentation. This cannot be undone.`,
      confirm_label: 'Delete Slide',
      danger: true,
    });
    if (!approved) return;
    await run('delete', async () => {
      const result = await api.delete_slide(target.id);
      show_result(result, `Deleted ${address(target.id)}`);
      set_selected_id(null);
      set_editing(false);
      set_form(null);
      notify('success', 'Slide Deleted');
    });
  };

  const move_earlier = () =>
    run('earlier', async () => {
      if (!selected || index < 1) return;
      const after_id = index === 1 ? null : slides[index - 2]!.id;
      show_result(await api.move_slide(selected.id, after_id), `Moved ${address(selected.id)} Earlier`);
    });

  const move_later = () =>
    run('later', async () => {
      if (!selected || index === -1 || index >= slides.length - 1) return;
      show_result(await api.move_slide(selected.id, slides[index + 1]!.id), `Moved ${address(selected.id)} Later`);
    });

  const reverse = () =>
    run('reverse', async () => {
      show_result(await api.reverse(deck.id), 'Reversed List');
      notify('success', 'List Reversed');
    });

  const delete_deck = async () => {
    const approved = await confirm({
      title: 'Delete Presentation?',
      message: `"${deck.title}" and all ${plural(deck.length, 'slide')} in it will be deleted. This cannot be undone.`,
      confirm_label: 'Delete Presentation',
      danger: true,
    });
    if (!approved) return;
    await run('delete_deck', async () => {
      await api.delete_deck(deck.id);
      notify('success', 'Presentation Deleted');
      await reload_decks();
      navigate('/', true);
    });
  };

  const added = (result: MutationPayload) => {
    set_adding(false);
    show_result(result, `Added ${address(result.focus_id)}`);
    const created = result.slides.find((slide) => slide.id === result.focus_id);
    if (created) {
      set_selected_id(created.id);
      set_form(form_from_slide(created));
      set_errors({});
      set_editing(true);
    }
    notify('success', 'Slide Added');
  };

  const preview = selected ? (editing && form ? preview_from_form(selected, form) : selected) : null;
  const none_selected_reason = 'Select A Slide First';

  return (
    <section className="panel" aria-labelledby="deck_title">
      <header className="panel_head">
        <div className="panel_heading">
          <h1 id="deck_title" className="panel_title">
            {deck.title}
          </h1>
          {deck.subtitle ? <p className="panel_sub">{deck.subtitle}</p> : null}
        </div>
        {is_admin ? (
          <div className="panel_tools">
            <IconButton icon="edit" label="Rename Presentation" onClick={() => set_renaming(true)} />
            <IconButton icon="trash" label="Delete Presentation" onClick={() => void delete_deck()} className="icon_danger" />
          </div>
        ) : null}
      </header>

      <div className="pointer_strip" role="status">
        <span className="strip_item">
          <Icon name="star" size={14} />
          Head <strong>{address(deck.head_id)}</strong>
        </span>
        <span className="strip_item">
          Length <strong>{deck.length}</strong>
        </span>
        {deck.category ? <span className="strip_item">{deck.category}</span> : null}
        <span className={`strip_item strip_${integrity.ok ? 'good' : 'bad'}`}>
          <Icon name={integrity.ok ? 'check' : 'alert'} size={14} />
          {integrity.ok ? 'Healthy' : 'Needs Repair'}
        </span>
      </div>

      {slides.length === 0 ? (
        <StatePanel
          kind="empty"
          title="No Slides Yet"
          message={is_admin ? 'Add the first slide to start this presentation.' : 'This presentation has no slides yet.'}
          action={is_admin ? <Button variant="primary" icon="plus" onClick={() => set_adding(true)}>Add Slide</Button> : undefined}
        />
      ) : (
        <NodeChain slides={slides} selected_id={selected_id} flash_id={flash_id} onSelect={(id) => void choose(id)} />
      )}

      {is_admin ? (
        <>
          <div className="action_bar" role="group" aria-label="Slide Actions">
            <Button variant="primary" icon="plus" onClick={() => set_adding(true)} disabled={busy !== null}>
              Add
            </Button>
            <Button icon="save" onClick={() => void save()} disabled={!editing || !dirty} loading={busy === 'save'} loading_label="Saving..." title={!editing ? 'Edit A Slide First' : !dirty ? 'No Changes To Save' : 'Save'}>
              Save
            </Button>
            <Button icon="edit" onClick={start_edit} disabled={!selected || editing || busy !== null} title={!selected ? none_selected_reason : 'Edit'}>
              Edit
            </Button>
            <Button variant="danger" icon="trash" onClick={() => void remove()} disabled={!selected || busy !== null} title={!selected ? none_selected_reason : 'Delete'}>
              Delete
            </Button>
          </div>
          <div className="action_bar action_bar_quiet" role="group" aria-label="List Actions">
            <Button icon="chevron_left" onClick={() => void move_earlier()} disabled={!selected || index < 1 || busy !== null} title={!selected ? none_selected_reason : 'Move Earlier'}>
              Move Earlier
            </Button>
            <Button icon="chevron_right" onClick={() => void move_later()} disabled={!selected || index === slides.length - 1 || busy !== null} title={!selected ? none_selected_reason : 'Move Later'}>
              Move Later
            </Button>
            <Button icon="reverse" onClick={() => void reverse()} disabled={slides.length < 2 || busy !== null} title={slides.length < 2 ? 'Needs At Least Two Slides' : 'Reverse List'}>
              Reverse List
            </Button>
          </div>
        </>
      ) : null}

      <div className={is_admin ? 'editor_split' : 'editor_split editor_split_single'}>
        <div className="editor_preview">
          <h3 className="section_title">{editing ? 'Live Preview' : 'Preview'}</h3>
          {preview ? <SlideStage slide={preview} /> : <div className="stage_placeholder">No Slide Selected</div>}
        </div>
        {is_admin ? (
          <div className="editor_form">
            <h3 className="section_title">Slide Details</h3>
            {editing && form ? (
              <SlideFormFields form={form} errors={errors} disabled={busy === 'save'} onChange={(patch) => set_form((current) => (current ? { ...current, ...patch } : current))} />
            ) : (
              <p className="editor_note">{selected ? 'Choose Edit To Change This Slide' : 'No Slide Selected'}</p>
            )}
          </div>
        ) : null}
      </div>

      {is_admin ? <PointerLog trace={trace} label={trace_label} /> : null}

      {is_admin && adding ? <AddSlideDialog deck={deck} selected_id={selected?.id ?? null} selected_title={selected?.title ?? null} onClose={() => set_adding(false)} onAdded={added} /> : null}
      {is_admin && renaming ? (
        <DeckDialog
          deck={deck}
          onClose={() => set_renaming(false)}
          onSaved={(result) => {
            apply_deck(result);
            set_renaming(false);
            notify('success', 'Presentation Renamed');
          }}
        />
      ) : null}
    </section>
  );
}

export function EditorView() {
  const { deck, reload_deck } = use_workspace();
  if (deck.status === 'loading') {
    return (
      <section className="panel" aria-busy="true">
        <Skeleton height="2.2rem" width="40%" />
        <Skeleton height="1.2rem" width="25%" />
        <ChainSkeleton />
      </section>
    );
  }
  if (deck.status === 'error') {
    return (
      <section className="panel">
        <StatePanel kind="error" title="Could Not Load This Presentation" message={deck.message} action={<Button variant="primary" onClick={() => void reload_deck()}>Try Again</Button>} />
      </section>
    );
  }
  return <EditorReady key={deck.data.deck.id} payload={deck.data} />;
}
