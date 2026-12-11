"use client";

import { useState } from "react";

/**
 * Lets someone pick or snap a photo, then shrinks it on the phone (max 1000 px,
 * JPEG) so it uploads fast and stays small in the database.
 * The result goes into a hidden form field called "photo".
 */
export function PhotoPicker() {
  const [dataUrl, setDataUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      setDataUrl(canvas.toDataURL("image/jpeg", 0.75));
    } catch {
      alert("Sorry, that photo couldn't be read. Try another?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input type="hidden" name="photo" value={dataUrl} />
      {dataUrl ? (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={dataUrl} alt="Your photo" className="h-20 w-20 rounded-xl object-cover" />
          <button type="button" onClick={() => setDataUrl("")} className="btn-ghost min-h-12 text-base">
            Remove photo
          </button>
        </div>
      ) : (
        <label className="btn-ghost w-full cursor-pointer">
          📷 {busy ? "Shrinking…" : "Add a photo (optional)"}
          <input type="file" accept="image/*" onChange={onPick} className="sr-only" />
        </label>
      )}
    </div>
  );
}
