"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/auth_layout";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Logo } from "@/components/common/logo";
import { Row } from "@/components/common/row";
import { TextField } from "@/components/common/text_field";
import { APP_NAME } from "@/config/app_config";
import { ApiError } from "@/services/api_service";
import { use_auth } from "@/state/auth_context";

function next_path(): string {
  const next = new URLSearchParams(window.location.search).get("next") ?? "/";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function LoginPage() {
  const { login, status } = use_auth();
  const router = useRouter();
  const [username, set_username] = useState("");
  const [password, set_password] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [message, set_message] = useState("");
  const [busy, set_busy] = useState(false);

  useEffect(() => { if (status === "authenticated") router.replace(next_path()); }, [status, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!username.trim()) next.username = "Enter Your Username Or Email";
    if (!password) next.password = "Enter Your Password";
    set_errors(next);
    set_message("");
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      await login(username.trim(), password);
      router.replace(next_path());
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length) set_errors(error.fields);
      else set_message(error instanceof ApiError ? error.message : "Something Went Wrong. Try Again Later");
    } finally {
      set_busy(false);
    }
  };

  return (
    <AuthLayout>
      <form className="login_card" onSubmit={submit} noValidate>
        <div className="login_card_head">
          <Logo size={48} className="login_mobile_mark" />
          <h1>Welcome Back</h1>
          <p className="muted">Log in to {APP_NAME} to take your slots and see your tickets.</p>
        </div>
        {message && <Banner kind="error">{message}</Banner>}
        <div>
          <TextField label="Username Or Email" value={username} onChange={set_username} error={errors.username} autoComplete="username" autoCapitalize="none" />
          <TextField label="Password" type="password" value={password} onChange={set_password} error={errors.password} autoComplete="current-password" />
        </div>
        <Row justify="between" fill><Button type="submit" variant="primary" icon="log_in" loading={busy}>Log In</Button></Row>
        <p className="muted login_help">New here? <Link href="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}
