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

export default function SignupPage() {
  use_page_title("Create Account");
  const { signup } = use_auth();
  const router = useRouter();
  const [values, set_values] = useState({ first_name: "", last_name: "", email: "", password: "", confirm: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [form_error, set_form_error] = useState("");
  const [loading, set_loading] = useState(false);
  const [help_open, set_help_open] = useState(false);

  const change = (key: keyof typeof values) => (event: { target: { value: string } }) => set_values((current) => ({ ...current, [key]: event.target.value }));

  async function on_submit(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!values.first_name.trim()) next.first_name = "First name is required.";
    if (!values.last_name.trim()) next.last_name = "Last name is required.";
    if (!values.email.trim()) next.email = "Email is required.";
    if (!values.password) next.password = "Password is required.";
    if (values.confirm !== values.password) next.confirm = "Passwords do not match.";
    set_errors(next);
    set_form_error("");
    if (Object.keys(next).length > 0) return;
    set_loading(true);
    try {
      await signup({
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email,
        password: values.password,
      });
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
      title="Sign Up"
      subtitle="Create an account to save your summaries."
      footer={
        <>
          <span>Already have an account?</span>
          <Link href="/login">Log In</Link>
        </>
      }
    >
      <form method="post" onSubmit={on_submit} noValidate style={{ display: "grid", gap: "0.25rem" }}>
        {form_error ? <Banner tone="error">{form_error}</Banner> : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0 0.75rem" }}>
          <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
            <TextField label="First Name" name="first_name" autoComplete="given-name" value={values.first_name} onChange={change("first_name")} error={errors.first_name} />
          </div>
          <div style={{ flex: "1 1 11rem", minWidth: 0 }}>
            <TextField label="Last Name" name="last_name" autoComplete="family-name" value={values.last_name} onChange={change("last_name")} error={errors.last_name} />
          </div>
        </div>
        <TextField label="Email" type="email" name="email" autoComplete="email" value={values.email} onChange={change("email")} error={errors.email} />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          value={values.password}
          onChange={change("password")}
          error={errors.password}
          on_help={() => set_help_open(true)}
        />
        <TextField label="Confirm Password" type="password" name="confirm" autoComplete="new-password" value={values.confirm} onChange={change("confirm")} error={errors.confirm} />
        <Row>
          <Button type="submit" variant="primary" loading={loading}>
            Create Account
          </Button>
        </Row>
      </form>
      <PasswordHelpDialog open={help_open} on_close={() => set_help_open(false)} />
    </AuthCard>
  );
}
