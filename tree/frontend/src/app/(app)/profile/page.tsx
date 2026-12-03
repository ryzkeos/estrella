"use client";

import { useState, type FormEvent } from "react";
import { PasswordHelpDialog } from "@/components/auth/password_help_dialog";
import { Badge } from "@/components/common/badge";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { CardGrid } from "@/components/common/card_grid";
import { PageHead } from "@/components/common/page_head";
import { PhotoSection } from "@/components/common/photo_section";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { RoleGate } from "@/components/auth/role_gate";
import { ROLE_LABEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { auth_service } from "@/services/auth_service";
import { use_page_title } from "@/shared/hooks/use_page_title";
import { format_date_time } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";

export default function ProfilePage() {
  use_page_title("Profile");
  return (
    <RoleGate roles={["user", "admin"]}>
      <ProfileContent />
    </RoleGate>
  );
}

function ProfileContent() {
  const { user, set_user } = use_auth();
  const { notify } = use_toast();
  const [profile, set_profile] = useState({ first_name: user?.first_name ?? "", last_name: user?.last_name ?? "" });
  const [profile_errors, set_profile_errors] = useState<Record<string, string>>({});
  const [profile_error, set_profile_error] = useState("");
  const [saving, set_saving] = useState(false);
  const [passwords, set_passwords] = useState({ current_password: "", new_password: "", confirm: "" });
  const [password_errors, set_password_errors] = useState<Record<string, string>>({});
  const [password_error, set_password_error] = useState("");
  const [changing, set_changing] = useState(false);
  const [help_open, set_help_open] = useState(false);

  if (!user) return null;

  async function save_profile(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!profile.first_name.trim()) next.first_name = "First name is required.";
    if (!profile.last_name.trim()) next.last_name = "Last name is required.";
    set_profile_errors(next);
    set_profile_error("");
    if (Object.keys(next).length > 0) return;
    set_saving(true);
    try {
      const result = await auth_service.update_profile(profile);
      set_user(result.user);
      notify("Profile saved.", "success");
    } catch (caught) {
      const failure = to_api_error(caught);
      set_profile_errors(failure.fields);
      if (Object.keys(failure.fields).length === 0) set_profile_error(failure.message);
    } finally {
      set_saving(false);
    }
  }

  async function change_password(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!passwords.current_password) next.current_password = "Current password is required.";
    if (!passwords.new_password) next.new_password = "New password is required.";
    if (passwords.confirm !== passwords.new_password) next.confirm = "Passwords do not match.";
    set_password_errors(next);
    set_password_error("");
    if (Object.keys(next).length > 0) return;
    set_changing(true);
    try {
      await auth_service.change_password({ current_password: passwords.current_password, new_password: passwords.new_password });
      set_passwords({ current_password: "", new_password: "", confirm: "" });
      notify("Password changed.", "success");
    } catch (caught) {
      const failure = to_api_error(caught);
      set_password_errors(failure.fields);
      if (Object.keys(failure.fields).length === 0) set_password_error(failure.message);
    } finally {
      set_changing(false);
    }
  }

  const pw = (key: keyof typeof passwords) => (event: { target: { value: string } }) => set_passwords((current) => ({ ...current, [key]: event.target.value }));

  return (
    <>
      <PageHead title="Profile" subtitle="Manage your photo, details, and password." />
      <CardGrid cols={3}>
        <PhotoSection />
        <Card>
          <form method="post" onSubmit={save_profile} noValidate style={{ display: "grid", gap: "0.25rem" }}>
            <SectionHead title="Your Details" note={<Badge tone="accent">{ROLE_LABEL[user.role]}</Badge>} />
            <div style={{ height: "var(--space_3)" }} />
            {profile_error ? <Banner tone="error">{profile_error}</Banner> : null}
            <TextField label="Email" value={user.email} disabled readOnly />
            <TextField label="First Name" value={profile.first_name} onChange={(event) => set_profile((current) => ({ ...current, first_name: event.target.value }))} error={profile_errors.first_name} />
            <TextField label="Last Name" value={profile.last_name} onChange={(event) => set_profile((current) => ({ ...current, last_name: event.target.value }))} error={profile_errors.last_name} />
            <p style={{ color: "var(--text_muted)", fontSize: "var(--text_caption)", marginBottom: "var(--space_3)" }}>{`Last login ${format_date_time(user.last_login_at)}.`}</p>
            <Row>
              <Button type="submit" variant="primary" loading={saving}>Save Profile</Button>
            </Row>
          </form>
        </Card>
        <Card>
          <form method="post" onSubmit={change_password} noValidate style={{ display: "grid", gap: "0.25rem" }}>
            <SectionHead title="Change Password" />
            <div style={{ height: "var(--space_3)" }} />
            {password_error ? <Banner tone="error">{password_error}</Banner> : null}
            <TextField label="Current Password" type="password" autoComplete="current-password" value={passwords.current_password} onChange={pw("current_password")} error={password_errors.current_password} />
            <TextField label="New Password" type="password" autoComplete="new-password" value={passwords.new_password} onChange={pw("new_password")} error={password_errors.new_password} on_help={() => set_help_open(true)} />
            <TextField label="Confirm New Password" type="password" autoComplete="new-password" value={passwords.confirm} onChange={pw("confirm")} error={password_errors.confirm} />
            <Row>
              <Button type="submit" variant="primary" loading={changing}>Change Password</Button>
            </Row>
          </form>
        </Card>
      </CardGrid>
      <PasswordHelpDialog open={help_open} on_close={() => set_help_open(false)} />
    </>
  );
}
