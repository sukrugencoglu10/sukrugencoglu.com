import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import type { Paket } from "@/components/ui/PaketCard";

export const getFeaturedPaketler = unstable_cache(
  async (): Promise<Paket[]> => {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return [];
    try {
      const supabase = createClient(url, key);
      const { data, error } = await supabase
        .from("paketler")
        .select("items")
        .eq("id", 1)
        .maybeSingle();
      if (error || !Array.isArray(data?.items)) return [];
      return (data.items as Paket[])
        .filter((p) => p.published && p.featured)
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
        .slice(0, 3);
    } catch {
      return [];
    }
  },
  ["paketler-featured-items"],
  { revalidate: 300 }
);
