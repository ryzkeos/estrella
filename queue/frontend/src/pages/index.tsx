import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";
import { Icon, type IconName } from "@/components/common/icon";
import { Logo } from "@/components/common/logo";
import { Row } from "@/components/common/row";
import { StatusTag } from "@/components/common/status_tag";
import { APP_NAME, APP_TAGLINE, DISPLAY_POLL_MS } from "@/config/app_config";
import { PublicLayout } from "@/layouts/public_layout";
import { api_get } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import type { DisplayData } from "@/types/models";

const ACTIONS: { href: string; icon: IconName; title: string; text: string }[] = [
  { href: "/kiosk", icon: "ticket", title: "Get a Number", text: "Pick your transaction and join the line." },
  { href: "/display", icon: "monitor", title: "Queue Display", text: "See which number each counter is serving." },
  { href: "/login", icon: "counter", title: "Staff Login", text: "Tellers and admins open the counter desk." },
];

export default function LandingPage() {
  const { user, ready } = use_auth();
  const router = useRouter();
  const display = use_async_data((signal) => api_get<DisplayData>("/display", signal), [], DISPLAY_POLL_MS);

  useEffect(() => {
    if (ready && user) void router.replace("/home");
  }, [ready, user, router]);

  const counters = display.data?.counters ?? [];

  return (
    <PublicLayout bar={false}>
      <section className="hero">
        <div className="hero_brand"><Logo size={56} /><span>{APP_NAME}</span></div>
        <h1>{format_text("First in line, first served")}</h1>
        <p className="muted">{format_text(APP_TAGLINE)}</p>
      </section>
      <Row justify="between" wrap className="action_row">
        {ACTIONS.map((action) => (
          <Link key={action.href} href={action.href} className="action_card">
            <span className="action_icon"><Icon name={action.icon} size={24} /></span>
            <strong>{format_text(action.title)}</strong>
            <span className="muted">{format_text(action.text)}</span>
          </Link>
        ))}
      </Row>
      {counters.length > 0 ? (
        <section className="live_strip" aria-label="Live counters">
          <h2>{format_text("Live now")}</h2>
          <div className="live_strip_rows">
            {counters.map((counter) => (
              <div key={counter.id} className="live_strip_row">
                <span>{counter.name}</span>
                <strong>{counter.now_serving?.number ?? (counter.status === "open" ? "Ready" : counter.status === "break" ? "On Break" : "Closed")}</strong>
                <StatusTag value={counter.status} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </PublicLayout>
  );
}
