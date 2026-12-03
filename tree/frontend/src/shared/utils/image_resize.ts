export class PhotoError extends Error {}

const MAX_SOURCE_BYTES = 25 * 1024 * 1024;

export async function square_jpeg(file: File, size = 512): Promise<Blob> {
  if (file.size > MAX_SOURCE_BYTES) throw new PhotoError("Choose an image under 25 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError("This file is not an image. Use JPEG, PNG, or WebP.");
  }
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new PhotoError("Your browser cannot prepare this image.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, size, size);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new PhotoError("Your browser cannot prepare this image."))), "image/jpeg", 0.9);
  });
}
