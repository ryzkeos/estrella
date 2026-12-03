"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PasswordHelpDialog } from "@/components/auth/password_help_dialog";
import { AuthCard } from "@/components/auth/auth_card";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Row } from "@/components/common/row";
import { TextField } from "@/components/common/text_field";
import { to_api_error } from "@/services/api_client";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { use_auth } from "@/state/auth_context";

export default function LoginPage() {
  use_page_title("Log In");
  const { login } = use_auth();
  const router = useRouter();
  const [email, set_email] = useState("");
  const [password, set_password] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState("");
  const [loading, set_loading] = useState(false);
  const [help_open, set_help_open] = useState(false);

  async function on_submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!email.trim()) next.email = "Email is required.";
    if (!password) next.password = "Password is required.";
    set_errors(next);
    set_form_error("");
    if (Object.keys(next).length > 0) return;
    set_loading(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (caught) {
      const error = to_api_error(caught);
      set_errors(error.fields);
      if (Object.keys(error.fields).length === 0) set_form_error(error.message);
    } finally {
      set_loading(false);
    }
  }

  return (
    <AuthCard
      title="Log In"
      subtitle="Enter your email and password."
      footer={
        <>
          <span>New here?</span>
          <Link href="/signup">Sign Up</Link>
        </>
      }
    >
      <form method="post" onSubmit={on_submit} noValidate style={{ display: "grid", gap: "0.25rem" }}>
        {form_error ? <Banner tone="error">{form_error}</Banner> : null}
        <TextField label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(event) => set_email(event.target.value)} error={errors.email} />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => set_password(event.target.value)}
          error={errors.password}
          on_help={() => set_help_open(true)}
        />
        <Row>
          <Button type="submit" variant="primary" loading={loading}>
            Log In
          </Button>
        </Row>
      </form>
      <PasswordHelpDialog open={help_open} on_close={() => set_help_open(false)} />
    </AuthCard>
  );
}
