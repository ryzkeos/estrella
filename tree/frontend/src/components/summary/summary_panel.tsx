"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { IconButton } from "@/components/common/icon_button";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { to_api_error } from "@/services/api_client";
import { summary_service } from "@/services/summary_service";
import { use_debounced_value } from "@/shared/hooks/use_debounced_value";
import { format_money } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import { use_selection } from "@/state/selection_context";
import type { SummaryResult } from "@/types";
import { SummaryView } from "./summary_view";
import styles from "./summary_panel.module.css";

const default_title = () => `Frozen Plan ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;

export function SummaryPanel({ on_select }: { on_select: (id: number) => void }) {
  const { user } = use_auth();
  const selection = use_selection();
  const { notify } = use_toast();
  const router = useRouter();
  const ids = selection.ids;
  const debounced = use_debounced_value(ids.join(","), 250);
  const [result, set_result] = useState<SummaryResult | null>(null);
  const [error, set_error] = useState("");
  const [title, set_title] = useState(default_title);
  const [note, set_note] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [saving, set_saving] = useState(false);

  useEffect(() => {
    if (!debounced) {
      set_result(null);
      return;
    }
    const controller = new AbortController();
    summary_service
      .preview(debounced.split(",").map(Number), controller.signal)
      .then((response) => {
        set_result(response.summary);
        set_error("");
      })
      .catch((caught) => {
        if (!controller.signal.aborted) set_error(to_api_error(caught).message);
      });
    return () => controller.abort();
  }, [debounced]);

  async function save() {
    set_errors({});
    if (!title.trim()) {
      set_errors({ title: "Title is required." });
      return;
    }
    set_saving(true);
    try {
      const saved = await summary_service.save({ title, note, product_ids: ids });
      notify("Summary saved.", "success");
      router.push(`/summaries/${saved.id}`);
    } catch (caught) {
      const failure = to_api_error(caught);
      set_errors(failure.fields);
      if (Object.keys(failure.fields).length === 0) notify(failure.message, "error");
    } finally {
      set_saving(false);
    }
  }

  async function copy() {
    if (!result) return;
    const lines = [title, "", result.text, "", ...result.items.map((item) => `- ${item.name}: ${format_money(item.price)}`)];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      notify("Summary copied.", "success");
    } catch {
      notify("Could not copy the summary.", "error");
    }
  }

  return (
    <div className={styles.panel}>
      <SectionHead title="Summary" note={`${ids.length} ${ids.length === 1 ? "Product" : "Products"}`} />
      {ids.length === 0 ? (
        <EmptyState icon="bookmark" title="No Products Yet" body="Pick a pack in the tree and add it to build your summary." />
      ) : !result ? (
        error ? <Banner tone="error">{error}</Banner> : <Banner tone="info">Building your summary.</Banner>
      ) : (
        <>
          <div className={styles.list}>
            {result.items.map((item) => (
              <div key={item.id} className={styles.item}>
                <button type="button" className={styles.item_name} title={item.name} onClick={() => on_select(item.id)}>
                  {item.name}
                </button>
                <span className={styles.item_price}>{format_money(item.price)}</span>
                <IconButton compact icon="close" label={`Remove ${item.name}`} onClick={() => selection.remove(item.id)} />
              </div>
            ))}
          </div>
          <SummaryView result={result} />
          <div className={styles.save}>
            {user ? (
              <>
                <TextField label="Summary Title" value={title} maxLength={80} onChange={(event) => set_title(event.target.value)} error={errors.title} />
                <TextField multiline label="Note (Optional)" value={note} maxLength={500} onChange={(event) => set_note(event.target.value)} error={errors.note} />
                <Row>
                  <Button variant="primary" icon="bookmark" loading={saving} onClick={save}>
                    Save Summary
                  </Button>
                  <Button icon="copy" onClick={copy}>
                    Copy Text
                  </Button>
                  <Button icon="trash" onClick={() => selection.clear()}>
                    Clear
                  </Button>
                </Row>
              </>
            ) : (
              <>
                <Banner tone="info">Log in or sign up to save this summary and open it later.</Banner>
                <Row>
                  <Button variant="primary" onClick={() => router.push("/login")}>Log In</Button>
                  <Button onClick={() => router.push("/signup")}>Sign Up</Button>
                  <Button icon="copy" onClick={copy}>Copy Text</Button>
                  <Button icon="trash" onClick={() => selection.clear()}>Clear</Button>
                </Row>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
