import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const BUCKET = "settleflow-private";

export async function uploadFile(
  path: string,
  file: File
): Promise<{ path: string | null; error: Error | null }> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false,
    });
  if (error) {
    return { path: null, error };
  }
  return { path: data.path, error: null };
}

export async function getSignedUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<{ url: string | null; error: Error | null }> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error) {
    return { url: null, error };
  }
  return { url: data.signedUrl, error: null };
}

export async function deleteFile(
  path: string
): Promise<{ error: Error | null }> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  return { error };
}
