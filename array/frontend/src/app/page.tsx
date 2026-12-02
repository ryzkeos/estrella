"use client";
import { useState } from "react";
import { DataBoundary } from "@/components/common/data_boundary";
import { FilterSelect } from "@/components/common/filter_select";
import { IconButton } from "@/components/common/icon_button";
import { Pagination } from "@/components/common/pagination";
import { Row } from "@/components/common/row";
import { TextField } from "@/components/common/text_field";
import { ArrayStrip } from "@/components/concert/array_strip";
import { ConcertCard } from "@/components/concert/concert_card";
import { APP_TAGLINE } from "@/config/app_config";
import { api, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import type { Concert, Paged } from "@/types/api";

const WHEN_OPTIONS = [{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" }, { value: "all", label: "All" }];
const PAGE_SIZE = 9;

export default function HomePage() {
  const [search, set_search] = useState("");
  const [q, set_q] = useState("");
  const [genre, set_genre] = useState("");
  const [when, set_when] = useState("upcoming");
  const [page, set_page] = useState(1);
  const list = use_async_data((signal) => api<Paged<Concert>>("/concerts" + query_string({ q, genre, when, page, page_size: PAGE_SIZE }), { signal }), [q, genre, when, page]);
  const genres = list.data?.meta.genres ?? [];
  const rows = list.data?.data ?? [];
  return (
    <>
      <section className="hero" aria-label="Welcome">
        <h1>Take your slot at the next live show.</h1>
        <p className="muted">{APP_TAGLINE}</p>
        <ArrayStrip label="front row" />
      </section>
      <form className="card toolbar toolbar_wrap" role="search" onSubmit={(event) => { event.preventDefault(); set_q(search.trim()); set_page(1); }}>
        <TextField compact label="Search Concerts" type="search" value={search} onChange={set_search} autoComplete="off" />
        <Row justify="between" className="toolbar_actions">
          <IconButton icon="search" label="Search" type="submit" className="icon_button_primary" />
          <FilterSelect label="Filter By Genre" value={genre} onChange={(value) => { set_genre(value); set_page(1); }} options={[{ value: "", label: "All Genres" }, ...genres.map((g) => ({ value: g, label: g }))]} />
          <FilterSelect label="Filter By Date" value={when} onChange={(value) => { set_when(value); set_page(1); }} options={WHEN_OPTIONS} />
        </Row>
      </form>
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Concerts Found" empty_body="Try another search or check back soon." skeleton_lines={4}>
        <Row justify="center" wrap fill className="concert_grid">
          {rows.map((concert) => <ConcertCard key={concert.id} concert={concert} />)}
        </Row>
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
    </>
  );
}
