import BlogListClient from "@/components/blog/BlogListClient";
import { getPublishedBlogPosts } from "@/lib/blog";

export default async function BlogListePage({
  params,
}: {
  params?: Promise<{ lang: string }>;
}) {
  const lang = params ? (await params).lang : "tr";
  const posts = await getPublishedBlogPosts();
  return <BlogListClient initialPosts={posts} lang={lang} />;
}
