import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { Button } from "@/components/common/button";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AuthLayout } from "@/layouts/auth_layout";
import { apply_api_error } from "@/shared/utils/form_utils";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";

export default function LoginPage() {
  const { login, user, ready } = use_auth();
  const router = useRouter();
  const toast = use_toast();
  const [email, set_email] = useState("");
  const [password, set_password] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  const next = typeof router.query.next === "string" && router.query.next.startsWith("/") && !router.query.next.startsWith("//") ? router.query.next : "/home";

  useEffect(() => {
    if (ready && user) void router.replace(next);
  }, [ready, user, next, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      await login(email, password);
      await router.replace(next);
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth_card auth_card_plain">
        <div>
          <h1>{format_text("Staff Login")}</h1>
          <p className="muted">{format_text("Log in to open your counter or manage the queue.")}</p>
        </div>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <TextField label="Email" type="email" autoComplete="email" value={email} onChange={set_email} error={errors.email} />
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={set_password} error={errors.password} />
          <Button type="submit" variant="primary" loading={busy}>Log In</Button>
        </form>
        <p className="auth_alt muted">{format_text("Are you a customer?")} <Link href="/kiosk">{format_text("Get a number")}</Link></p>
      </div>
    </AuthLayout>
  );
}
