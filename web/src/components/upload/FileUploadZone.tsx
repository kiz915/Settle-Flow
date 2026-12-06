"use client";

import React, { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { UploadProgress, type UploadTaskItem } from "./UploadProgress";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);

export function FileUploadZone({
  orgId,
  invoiceId,
  docType = "invoice_pdf",
  label = "Drop PDF invoices or compliance docs here",
  onUploaded,
}: {
  orgId: string;
  invoiceId?: string;
  docType?: string;
  label?: string;
  onUploaded?: (result: { storage_path: string; signed_url: string | null }) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [dragging, setDragging] = useState(false);
  const [tasks, setTasks] = useState<UploadTaskItem[]>([]);
  const filesMapRef = useRef<Map<string, File>>(new Map());

  async function uploadSingle(id: string, file: File) {
    if (!ALLOWED_TYPES.has(file.type)) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, status: "error", progress: 100, error: "PDF, PNG, or JPEG only." }
            : t
        )
      );
      toast.error(`${file.name}: Only PDF, PNG, or JPEG allowed.`);
      return;
    }
    if (file.size > MAX_BYTES) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, status: "error", progress: 100, error: "Exceeds 10 MB limit." }
            : t
        )
      );
      toast.error(`${file.name}: Maximum size is 10 MB.`);
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: "uploading", progress: 40, error: undefined } : t
      )
    );

    try {
      const fd = new FormData();
      fd.append("org_id", orgId);
      fd.append("doc_type", docType);
      if (invoiceId) fd.append("invoice_id", invoiceId);
      fd.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = (await res.json()) as {
        data?: { storage_path: string; signed_url: string | null };
        error?: { message?: string };
      };

      if (!res.ok || !json.data) {
        const msg = json.error?.message ?? "Upload failed";
        setTasks((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, status: "error", progress: 100, error: msg } : t
          )
        );
        toast.error("Upload failed", {
          action: { label: "Retry", onClick: () => void uploadSingle(id, file) },
        });
        return;
      }

      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: "done", progress: 100 } : t))
      );
      toast.success(
        invoiceId ? "Upload complete — extraction queued" : "Upload complete"
      );
      onUploaded?.(json.data);
    } catch {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, status: "error", progress: 100, error: "Network error" }
            : t
        )
      );
      toast.error("Upload failed");
    }
  }

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).map((file) => {
      const id = crypto.randomUUID();
      filesMapRef.current.set(id, file);
      return { id, file };
    });

    setTasks((prev) => [
      ...incoming.map(({ id, file }) => ({
        id,
        fileName: file.name,
        progress: 10,
        status: "uploading" as const,
      })),
      ...prev,
    ]);

    for (const { id, file } of incoming) {
      void uploadSingle(id, file);
    }
  }

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
          dragging
            ? "border-zinc-950 bg-lime-50"
            : "border-zinc-200 bg-slate-50 hover:border-zinc-400"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <UploadCloud className="w-6 h-6 text-zinc-500 mx-auto mb-2" />
        <p className="text-xs font-semibold text-zinc-900">{label}</p>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          PDF, PNG, or JPEG up to 10 MB • Private org bucket
        </p>
      </div>

      <UploadProgress
        items={tasks}
        onRetry={(id) => {
          const f = filesMapRef.current.get(id);
          if (f) void uploadSingle(id, f);
        }}
        onCancel={(id) => {
          filesMapRef.current.delete(id);
          setTasks((prev) => prev.filter((t) => t.id !== id));
        }}
      />
    </div>
  );
}
