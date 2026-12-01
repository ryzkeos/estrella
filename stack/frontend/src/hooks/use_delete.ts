import { useCallback } from 'react';
import { use_ui } from '../context/ui_context';
import { api, error_message, type Resource } from '../lib/api';
import { use_busy } from './use_busy';

interface DeleteRequest {
  resource: Resource;
  id: string;
  title: string;
  message: string;
  success: string;
}

export function use_delete(on_done: () => void) {
  const { notify, confirm } = use_ui();
  const { run, is_busy } = use_busy();

  const request_delete = useCallback(
    (request: DeleteRequest) =>
      run(async () => {
        const accepted = await confirm({ title: request.title, message: request.message, confirm_label: 'Delete' });
        if (!accepted) return;
        try {
          await api.remove(request.resource, request.id);
          notify(request.success, 'success');
          on_done();
        } catch (error) {
          notify(error_message(error), 'error');
        }
      }),
    [run, confirm, notify, on_done],
  );

  return { request_delete, is_busy };
}
