import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";

export const getPublishedBlogPosts = unstable_cache(
  async (): Promise<any[]> => {
    try {
      const supabase = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );
      const { data } = await supabase
        .from("blog_yazilari")
        .select("items")
        .eq("id", 1)
        .single();

      if (!Array.isArray(data?.items)) return [];
      return data.items.filter((p: any) => p.published);
    } catch {
      return [];
    }
  },
  ["blog-yazilari-published"],
  { revalidate: 300 }
);
