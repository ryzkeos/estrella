"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AvatarCropper } from "@/components/profile/avatar_cropper";
import { PhotoUploader } from "@/components/profile/photo_uploader";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_text } from "@/shared/utils/format_text";
import { format_datetime } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";

function Profile() {
  const { user, refresh } = use_auth();
  const toast = use_toast();
  const [full_name, set_full_name] = useState(user?.full_name ?? "");
  const [email, set_email] = useState(user?.email ?? "");
  const [phone, set_phone] = useState(user?.phone ?? "");
  const [info_errors, set_info_errors] = useState<Record<string, string>>({});
  const [saving_info, set_saving_info] = useState(false);
  const [picked, set_picked] = useState<File | null>(null);
  const [saving_photo, set_saving_photo] = useState(false);
  const [current, set_current] = useState("");
  const [next_password, set_next_password] = useState("");
  const [password_errors, set_password_errors] = useState<Record<string, string>>({});
  const [saving_password, set_saving_password] = useState(false);

  if (!user) return null;
  const dirty = full_name.trim() !== user.full_name || email.trim() !== (user.email ?? "") || phone.trim() !== (user.phone ?? "");

  const save_info = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving_info || !dirty) return;
    const next: Record<string, string> = {};
    if (full_name.trim().length < 2) next.full_name = "Enter Your Full Name";
    set_info_errors(next);
    if (Object.keys(next).length) return;
    set_saving_info(true);
    try {
      await api_data("/profile", { method: "PATCH", body: { full_name, email, phone } });
      await refresh();
      toast.show("success", "Profile Saved");
    } catch (error) {
      apply_api_error(error, set_info_errors, (message) => toast.show("error", message));
    } finally {
      set_saving_info(false);
    }
  };

  const reset_info = () => { set_full_name(user.full_name); set_email(user.email ?? ""); set_phone(user.phone ?? ""); set_info_errors({}); };

  const save_photo = async (image: string) => {
    set_saving_photo(true);
    try {
      await api_data("/profile/avatar", { method: "PUT", body: { image } });
      await refresh();
      set_picked(null);
      toast.show("success", "Photo Updated");
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_saving_photo(false);
    }
  };

  const save_password = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving_password) return;
    const next: Record<string, string> = {};
    if (!current) next.current_password = "Enter Your Current Password";
    if (next_password.length < 8) next.new_password = "Use At Least 8 Characters";
    set_password_errors(next);
    if (Object.keys(next).length) return;
    set_saving_password(true);
    try {
      await api_data("/auth/change_password", { method: "POST", body: { current_password: current, new_password: next_password } });
      toast.show("success", "Password Changed");
      set_current("");
      set_next_password("");
    } catch (error) {
      apply_api_error(error, set_password_errors, (message) => toast.show("error", message));
    } finally {
      set_saving_password(false);
    }
  };

  return (
    <>
      <PageHead title="Profile" subtitle="Your details, photo and password." />
      <section className="card profile_hero" aria-label="Profile Summary">
        <PhotoUploader name={user.full_name} version={user.avatar_version} onFile={set_picked} onError={(message) => toast.show("error", message)} />
        <div className="profile_identity">
          <div>
            <h2 className="profile_title" title={user.full_name}>{user.full_name}</h2>
            <p className="muted">@{user.username}</p>
          </div>
          <Row justify="start" wrap className="profile_tags">
            <span className="status_tag status_tag_info">{format_text(user.role)}</span>
          </Row>
          <DetailList items={[["Email", user.email], ["Last Login", format_datetime(user.last_login_at)], ["Member Since", format_datetime(user.created_at)]]} />
        </div>
      </section>
      <Row justify="center" wrap fill className="card_grid">
        <form className="card card_form" onSubmit={save_info} noValidate>
          <SectionHead title="Personal Information" />
          <div>
            <TextField label="Full Name" value={full_name} onChange={set_full_name} error={info_errors.full_name} maxLength={120} autoComplete="name" />
            <TextField label="Email" type="email" value={email} onChange={set_email} error={info_errors.email} maxLength={120} autoComplete="email" />
            <TextField label="Phone" value={phone} onChange={set_phone} error={info_errors.phone} inputMode="tel" maxLength={20} autoComplete="tel" />
            <TextField label="Username" value={user.username} onChange={() => undefined} disabled />
          </div>
          <Row justify="between" fill>
            <Button onClick={reset_info} disabled={!dirty || saving_info}>Reset</Button>
            <Button type="submit" variant="primary" icon="check" loading={saving_info} disabled={!dirty}>Save Changes</Button>
          </Row>
        </form>
        <form className="card card_form" onSubmit={save_password} noValidate>
          <SectionHead title="Change Password" />
          <div>
            <TextField label="Current Password" type="password" value={current} onChange={set_current} error={password_errors.current_password} autoComplete="current-password" />
            <TextField label="New Password" type="password" value={next_password} onChange={set_next_password} error={password_errors.new_password} autoComplete="new-password" />
          </div>
          <Row justify="between" fill>
            <Button type="submit" variant="primary" loading={saving_password}>Save Password</Button>
          </Row>
        </form>
      </Row>
      {picked && <AvatarCropper file={picked} saving={saving_photo} onCancel={() => set_picked(null)} onSave={save_photo} />}
    </>
  );
}

export default function ProfilePage() {
  return <RoleGuard><Profile /></RoleGuard>;
}
