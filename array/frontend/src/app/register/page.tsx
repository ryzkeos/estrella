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

export default function RegisterPage() {
  const { register, status } = use_auth();
  const router = useRouter();
  const [full_name, set_full_name] = useState("");
  const [email, set_email] = useState("");
  const [password, set_password] = useState("");
  const [confirm, set_confirm] = useState("");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [message, set_message] = useState("");
  const [busy, set_busy] = useState(false);

  useEffect(() => { if (status === "authenticated") router.replace("/"); }, [status, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (full_name.trim().length < 2) next.full_name = "Enter Your Full Name";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter A Valid Email";
    if (password.length < 8) next.password = "Use At Least 8 Characters";
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) next.password = "Use Letters And Numbers";
    if (confirm !== password) next.confirm = "Passwords Do Not Match";
    set_errors(next);
    set_message("");
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      await register(full_name.trim(), email.trim(), password);
      router.replace("/");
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
          <h1>Create Your Account</h1>
          <p className="muted">Join {APP_NAME} to take slots at the concerts you want.</p>
        </div>
        {message && <Banner kind="error">{message}</Banner>}
        <div>
          <TextField label="Full Name" value={full_name} onChange={set_full_name} error={errors.full_name} autoComplete="name" maxLength={120} />
          <TextField label="Email" type="email" value={email} onChange={set_email} error={errors.email} autoComplete="email" autoCapitalize="none" />
          <TextField label="Password" type="password" value={password} onChange={set_password} error={errors.password} autoComplete="new-password" />
          <TextField label="Confirm Password" type="password" value={confirm} onChange={set_confirm} error={errors.confirm} autoComplete="new-password" />
        </div>
        <Row justify="between" fill><Button type="submit" variant="primary" icon="check" loading={busy}>Create Account</Button></Row>
        <p className="muted login_help">Already have an account? <Link href="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}
