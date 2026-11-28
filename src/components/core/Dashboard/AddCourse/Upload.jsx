import { useEffect, useState } from "react"
import { useDropzone } from "react-dropzone"
import { FiUploadCloud, FiX } from "react-icons/fi"

import { cn } from "../../../ui"

const MAX_IMAGE_MB = 5
const MAX_VIDEO_MB = 200

/**
 * Controlled drag-and-drop uploader.
 * value: File | null (new file)    existingUrl: currently saved media URL
 */
export default function Upload({ label, video = false, value, onChange, existingUrl, error, disabled }) {
  const [preview, setPreview] = useState(existingUrl || "")
  const [localError, setLocalError] = useState("")

  useEffect(() => {
    if (!value) {
      setPreview(existingUrl || "")
      return
    }
    const url = URL.createObjectURL(value)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [value, existingUrl])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: video
      ? { "video/*": [".mp4", ".webm", ".mov"] }
      : { "image/*": [".jpeg", ".jpg", ".png", ".webp"] },
    multiple: false,
    disabled,
    onDrop: (accepted, rejected) => {
      setLocalError("")
      if (rejected.length) return setLocalError(`Please choose a ${video ? "video" : "JPG/PNG/WebP image"} file`)
      const file = accepted[0]
      if (!file) return
      const limit = video ? MAX_VIDEO_MB : MAX_IMAGE_MB
      if (file.size > limit * 1024 * 1024) return setLocalError(`File must be under ${limit} MB`)
      onChange(file)
    },
  })

  return (
    <div>
      {label && <p className="label">{label}</p>}
      {preview ? (
        <div className="relative overflow-hidden rounded-2xl border border-ink-600 bg-ink-900">
          {video ? (
            <video src={preview} controls className="aspect-video w-full bg-black" />
          ) : (
            <img src={preview} alt="" className="aspect-video w-full object-cover" />
          )}
          {!disabled && (
            <div className="flex items-center justify-between gap-2 border-t border-ink-700 px-3 py-2">
              <span className="truncate text-xs text-ink-400">{value ? value.name : "Current file"}</span>
              <div className="flex gap-2">
                <span {...getRootProps()} className="btn-ghost btn-sm cursor-pointer">
                  <input {...getInputProps()} />
                  Replace
                </span>
                {value && (
                  <button type="button" onClick={() => onChange(null)} className="btn-ghost btn-sm" aria-label="Remove">
                    <FiX />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={cn(
            "flex aspect-video cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed bg-ink-900/60 p-6 text-center transition",
            isDragActive ? "border-brand-400 bg-brand-500/10" : error || localError ? "border-rose-500/60" : "border-ink-600 hover:border-ink-400"
          )}
        >
          <input {...getInputProps()} />
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-500/15 text-xl text-brand-300">
            <FiUploadCloud />
          </span>
          <p className="text-sm text-ink-200">
            Drag & drop a {video ? "video" : "thumbnail"}, or <span className="font-semibold text-brand-300">browse</span>
          </p>
          <p className="text-xs text-ink-500">
            {video ? `MP4/WebM up to ${MAX_VIDEO_MB} MB` : `16:9 recommended (1280×720) · up to ${MAX_IMAGE_MB} MB`}
          </p>
        </div>
      )}
      {(localError || error) && <p className="field-error">{localError || error}</p>}
    </div>
  )
}
