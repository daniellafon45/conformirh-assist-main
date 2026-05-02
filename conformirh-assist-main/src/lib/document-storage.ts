import { supabase } from '@/lib/supabase';

export async function uploadGeneratedFile(
  buffer: ArrayBuffer | Uint8Array,
  userId: string,
  docId: string,
  ext: 'pdf' | 'docx'
): Promise<string> {
  const path = `exports/${userId}/${docId}.${ext}`;
  const mime =
    ext === 'pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const blob = new Blob([buffer], { type: mime });
  const { error } = await supabase.storage.from('user-references').upload(path, blob, {
    upsert: true,
    contentType: mime,
  });
  if (error) throw error;
  const { data } = supabase.storage.from('user-references').getPublicUrl(path);
  return data.publicUrl;
}
