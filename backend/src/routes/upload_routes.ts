import { HttpError, send_json } from '../http_utils.js';
import type { Router } from '../router.js';
import { detect_image, save_upload } from '../uploads.js';

export function register_upload_routes(router: Router): void {
  router.add(
    'POST',
    '/api/uploads',
    async ({ raw, res }) => {
      if (raw.length === 0) throw new HttpError(400, 'no file received');
      const kind = detect_image(raw);
      if (!kind) throw new HttpError(415, 'only png, jpg and webp images are allowed');
      const url = await save_upload(raw, kind.extension);
      send_json(res, 201, { url });
    },
    { admin: true, raw: true },
  );
}
