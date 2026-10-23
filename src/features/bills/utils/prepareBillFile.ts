export const MAX_BILL_FILE_BYTES = 4 * 1024 * 1024;
export const ACCEPTED_BILL_TYPES =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";

const SHRINKABLE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const SHRINK_ABOVE_BYTES = 3 * 1024 * 1024;
const MAX_LONG_EDGE_PX = 2200;

export class BillFileError extends Error {}

/**
 * Checks the file and shrinks large phone photos in the browser, so they stay under the
 * 4 MB upload limit while keeping the text sharp enough to read.
 */
export async function prepareBillFile(file: File): Promise<File> {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isImage = file.type.startsWith("image/");
  if (!isPdf && !isImage) {
    throw new BillFileError("Upload a photo (JPG, PNG, WEBP or HEIC) or a PDF of your bill.");
  }

  if (!SHRINKABLE_TYPES.includes(file.type) || file.size <= SHRINK_ABOVE_BYTES) {
    if (file.size > MAX_BILL_FILE_BYTES) {
      throw new BillFileError(
        isPdf
          ? "That PDF is larger than 4 MB. Upload just the bill's first page or a photo of it."
          : "That photo is larger than 4 MB. Take a new photo or save it as JPG.",
      );
    }
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_LONG_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new BillFileError("Your browser couldn't prepare this photo. Try another one.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob || blob.size > MAX_BILL_FILE_BYTES) {
    throw new BillFileError("That photo is too large even after shrinking. Try a closer photo of the bill.");
  }
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}
