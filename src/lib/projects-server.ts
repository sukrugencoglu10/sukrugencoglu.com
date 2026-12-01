import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import type { Project } from "./projects";

// Vaka çalışmalarını sunucuda 5 dk önbellekli okur; sayfa HTML'i anında gelir.
export const getProjects = unstable_cache(
  async (): Promise<Project[]> => {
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
  },
  ["vaka-calismalari-items"],
  { revalidate: 300 }
);
