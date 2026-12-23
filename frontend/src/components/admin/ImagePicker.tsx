// Car photo field: upload from this device (click or drag & drop).
// Uploads go to the backend straight away; onChange gets the saved path.

import { useId, useRef, useState, type DragEvent } from "react";
import { adminUploadsApi } from "../../api/adminApi";
import { errorMessage } from "../../api/client";
import { Spinner } from "../ui/Spinner";
import "./ImagePicker.css";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

interface ImagePickerProps {
  value: string;
  error?: string;
  onChange: (path: string) => void;
}

export function ImagePicker({ value, error, onChange }: ImagePickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setUploadError("Use a JPG, PNG or WebP photo.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const { path } = await adminUploadsApi.carImage(file);
      onChange(path);
    } catch (err) {
      setUploadError(errorMessage(err)); // e.g. "The photo is larger than 5 MB."
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = ""; // allow choosing the same file again
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    upload(event.dataTransfer.files[0]);
  }

  const shownError = uploadError || error;

  return (
    <div className="field">
      <span className="field-label">Photo</span>

      <div
        className={`image-picker ${dragging ? "dragging" : ""} ${shownError ? "has-error" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="image-picker-thumb">
          {value ? <img src={value} alt="Selected car" /> : <span>No photo</span>}
          {uploading && (
            <div className="image-picker-busy">
              <Spinner label="Uploading..." />
            </div>
          )}
        </div>

        <div className="image-picker-body">
          <label htmlFor={inputId} className="btn btn-secondary image-picker-button">
            {value ? "Replace photo" : "Upload photo"}
          </label>
          <input id={inputId} ref={inputRef} type="file" accept={ACCEPTED.join(",")} className="sr-only"
            disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
          <p className="field-hint">Drag a photo here or choose one from this device. JPG, PNG or WebP.</p>
        </div>
      </div>

      {shownError && <p className="field-error">{shownError}</p>}
    </div>
  );
}
