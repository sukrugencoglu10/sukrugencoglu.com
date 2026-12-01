import { createClient } from "@supabase/supabase-js";
import type { Project } from "./projects";

// Vaka çalışmalarını sunucuda okur; sayfa HTML'i ilk yüklemede tabloyla gelir
// (arama motorları ve yapay zekâ tarayıcıları "Yükleniyor..." yerine içeriği görür).
export async function getProjects(): Promise<Project[]> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return [];
  try {
    const supabase = createClient(url, key);
    const { data, error } = await supabase
      .from("vaka_calismalari")
      .select("items")
      .eq("id", 1)
      .single();
    if (error || !data) return [];
    return Array.isArray(data.items) ? (data.items as Project[]) : [];
  } catch {
    return [];
  }
}
