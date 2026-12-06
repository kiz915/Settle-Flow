"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, FileUp, Lock, Trash2 } from "lucide-react";

interface DocRow {
  id: string;
  doc_type: string;
  storage_path: string;
  status: string;
  expires_at: string | null;
  created_at: string;
  signed_url: string | null;
}

export function DocumentsVaultPanel({
  orgId,
  canDelete,
}: {
  orgId: string;
  canDelete: boolean;
}) {
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [docType, setDocType] = useState("w9");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    const res = await fetch(`/api/v1/organizations/${orgId}/documents`);
    if (!res.ok) return;
    const json = (await res.json()) as { data?: { documents: DocRow[] } };
    setDocs(json.data?.documents ?? []);
  }, [orgId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/organizations/${orgId}/documents`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { data?: { documents: DocRow[] } } | null) => {
        if (active && json?.data?.documents) {
          setDocs(json.data.documents);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [orgId]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("doc_type", docType);
      const res = await fetch(`/api/v1/organizations/${orgId}/documents`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(json.error?.message ?? "Failed to upload file.");
        return;
      }
      setFile(null);
      await loadDocs();
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(docId: string) {
    await fetch(`/api/v1/organizations/${orgId}/documents/${docId}`, {
      method: "DELETE",
    });
    await loadDocs();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleUpload}
        className="lg:col-span-5 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3"
      >
        <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-600" />
          Private Compliance &amp; Invoice Vault
        </h3>
        <p className="text-xs text-zinc-500">
          Files are stored in private org folders (`settleflow-private`) and served only via 5-minute signed URLs.
        </p>

        <select
          value={docType}
          onChange={(e) => setDocType(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-zinc-200 text-xs"
        >
          <option value="w9">W-9 Tax Form</option>
          <option value="coi">Certificate of Insurance (COI)</option>
          <option value="gst_certificate">GST Registration Certificate</option>
          <option value="msme">MSME / Udyam Certificate</option>
          <option value="invoice_pdf">Invoice PDF</option>
        </select>

        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full text-xs text-zinc-600 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-zinc-100 file:text-zinc-900"
        />

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={!file || uploading}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-zinc-950 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
        >
          <FileUp className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload to Vault"}
        </button>
      </form>

      <div className="lg:col-span-7 rounded-3xl bg-white border border-zinc-200/80 p-6 shadow-[var(--shadow-card)] space-y-3">
        <h3 className="text-sm font-bold text-zinc-950">Uploaded Documents</h3>
        {docs.length === 0 ? (
          <p className="text-xs text-zinc-400">
            No documents uploaded yet. Upload your W-9, COI, GST, or invoice PDFs.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {docs.map((doc) => {
              const filename = doc.storage_path.split("/").pop() ?? doc.storage_path;
              return (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-zinc-200/70"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-950 truncate">{filename}</p>
                    <p className="text-[11px] font-mono text-zinc-500">
                      {doc.doc_type} • {doc.status}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {doc.signed_url && (
                      <a
                        href={doc.signed_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-zinc-200 font-semibold text-zinc-800"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open
                      </a>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(doc.id)}
                        className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600 cursor-pointer"
                        aria-label="Delete document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
