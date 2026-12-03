"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { CardGrid } from "@/components/common/card_grid";
import { ErrorState } from "@/components/common/error_state";
import { PageHead } from "@/components/common/page_head";
import { SectionHead } from "@/components/common/section_head";
import { SkeletonList } from "@/components/common/skeleton";
import { Tabs } from "@/components/common/tabs";
import { ProductPanel } from "@/components/summary/product_panel";
import { SummaryPanel } from "@/components/summary/summary_panel";
import { CategoryCards } from "@/components/tree/category_cards";
import styles from "@/components/tree/explore.module.css";
import { LevelSteps } from "@/components/tree/level_steps";
import { Trail } from "@/components/tree/trail";
import { TreeDiagram } from "@/components/tree/tree_diagram";
import { TreeOutline } from "@/components/tree/tree_outline";
import { MAX_LEVEL } from "@/config/constants";
import { use_media_query } from "@/shared/hooks/use_media_query";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { ancestors } from "@/shared/utils/tree_index";
import { use_selection } from "@/state/selection_context";
import { use_tree } from "@/state/tree_context";

function Explore() {
  use_page_title("Explore");
  const tree = use_tree();
  const selection = use_selection();
  const router = useRouter();
  const params = useSearchParams();
  const wide = use_media_query("(min-width: 64rem)");
  const [view, set_view] = useState<"diagram" | "outline" | null>(null);
  const index = tree.index;
  const head = <PageHead title="Frozen Food Pathway" subtitle="Pick a category, follow the tree to a pack, and build your summary." />;

  if (tree.status === "error" && !index) {
    return (
      <>
        {head}
        <ErrorState message={tree.error?.message ?? ""} on_retry={tree.reload} />
      </>
    );
  }
  if (!index || !index.root) {
    return (
      <>
        {head}
        <SkeletonList rows={5} height="4.5rem" label="Loading The Tree" />
      </>
    );
  }

  const root = index.root;
  const requested = Number(params.get("node")) || null;
  const selected = (requested ? index.by_id.get(requested) : undefined) ?? root;
  const mode = view ?? (wide ? "diagram" : "outline");
  const select = (id: number) => router.replace(id === root.id ? "/" : `/?node=${id}`, { scroll: false });

  return (
    <>
      <PageHead
        title="Frozen Food Pathway"
        subtitle="Pick a category, follow the tree to a pack, and build your summary."
        actions={
          <Button icon="refresh" onClick={() => select(root.id)}>
            Start Over
          </Button>
        }
      />
      <div className={styles.stack}>
        <SectionHead title="Frozen Categories" note={`${root.product_count} Products`} />
        <CategoryCards index={index} selected_id={selected.id} on_select={select} />
      </div>
      <Card>
        <div className={styles.stack}>
          <SectionHead title="Pathway Tree" note={`Level ${selected.level} of ${MAX_LEVEL}`} />
          <LevelSteps level={selected.level} />
          <Trail items={ancestors(index, selected.id)} on_select={select} />
          <Tabs
            label="Tree View"
            items={[
              { id: "diagram", label: "Diagram" },
              { id: "outline", label: "Outline" },
            ]}
            value={mode}
            on_change={(id) => set_view(id as "diagram" | "outline")}
          />
          {mode === "diagram" ? (
            <TreeDiagram index={index} selected_id={selected.id} chosen={selection.ids} on_select={select} />
          ) : (
            <TreeOutline index={index} selected_id={selected.id} chosen={selection.ids} on_select={select} />
          )}
        </div>
      </Card>
      <CardGrid cols={2}>
        <Card>
          <ProductPanel index={index} node={selected} on_select={select} />
        </Card>
        <Card>
          <SummaryPanel on_select={select} />
        </Card>
      </CardGrid>
    </>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<SkeletonList rows={5} height="4.5rem" label="Loading" />}>
      <Explore />
    </Suspense>
  );
}
