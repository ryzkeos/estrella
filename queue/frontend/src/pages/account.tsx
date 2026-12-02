import { useState } from "react";
import { Button } from "@/components/common/button";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { AppLayout } from "@/layouts/app_layout";
import { api_post } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/form_utils";
import { use_auth } from "@/state/auth_context";

export default function AccountPage() {
  const { user } = use_auth();
  const toast = use_toast();
  const [values, set_values] = useState({ current_password: "", new_password: "" });
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    set_errors({});
    try {
      await api_post("/auth/change_password", values);
      set_values({ current_password: "", new_password: "" });
      toast("Password changed.");
    } catch (error) {
      apply_api_error(error, set_errors, toast);
    } finally {
      set_busy(false);
    }
  }

  return (
    <AppLayout>
      <PageHead title="Account" subtitle="Your sign in details." />
      <div className="info_grid">
        <section className="info_card" aria-label="Details">
          <SectionHead title="Details" />
          <dl className="info_list">
            <div className="info_row"><dt>Name</dt><dd>{user?.name}</dd></div>
            <div className="info_row"><dt>Email</dt><dd title={user?.email}>{user?.email}</dd></div>
            <div className="info_row"><dt>Role</dt><dd>{user ? <StatusTag value={user.role} /> : null}</dd></div>
          </dl>
        </section>
        <form className="info_card" onSubmit={(event) => void submit(event)} noValidate>
          <SectionHead title="Password" />
          <div className="form_grid">
            <TextField label="Current Password" type="password" autoComplete="current-password" value={values.current_password} onChange={(value) => set_values((c) => ({ ...c, current_password: value }))} error={errors.current_password} />
            <TextField label="New Password" type="password" autoComplete="new-password" value={values.new_password} onChange={(value) => set_values((c) => ({ ...c, new_password: value }))} error={errors.new_password} />
          </div>
          <Row justify="between"><Button type="submit" variant="primary" loading={busy} disabled={!values.current_password || !values.new_password}>Update Password</Button></Row>
        </form>
      </div>
    </AppLayout>
  );
}
