import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleLayout from "@/components/ArticleLayout";
import {
  getAllIndexRaw,
  getArticleDoc,
  getCategory,
  getRelatedArticles,
  isArticlePublished,
} from "@/lib/articles-server";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 86400;
export const dynamicParams = true;

export function generateStaticParams() {
  // Pre-renderizar en build las URLs activas en Día 1; las de bóveda se sirven bajo demanda vía ISR 86400
  return getAllIndexRaw()
    .filter((a) => isArticlePublished(a))
    .map((a) => ({
      categoria: a.category,
      slug: a.slug,
    }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}): Promise<Metadata> {
  const { categoria, slug } = await params;
  const doc = getArticleDoc(categoria, slug);
  if (!doc) return {};

  const url = `${SITE_URL}${doc.path}`;
  const published = isArticlePublished(doc);
  const metaDesc = doc.metaDescription || doc.excerpt;

  return {
    title: { absolute: doc.seoTitle || doc.title },
    description: metaDesc,
    alternates: { canonical: url },
    robots: published
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      locale: "es_ES",
      title: doc.seoTitle || doc.title,
      description: metaDesc,
      publishedTime: doc.seoStatus === "vault" ? doc.releaseAt : doc.datePublished,
      modifiedTime: doc.seoStatus === "vault" ? doc.releaseAt : doc.dateModified,
      ...(doc.image?.src
        ? {
            images: [
              {
                url: `${SITE_URL}${doc.image.src}`,
                width: doc.image.width || 1200,
                height: doc.image.height || 675,
                alt: doc.image.alt || doc.title,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ categoria: string; slug: string }>;
}) {
  const { categoria, slug } = await params;
  const doc = getArticleDoc(categoria, slug);
  const category = getCategory(categoria);
  if (!doc || !category) notFound();

  const related = getRelatedArticles(doc.path, 6);
  const isPublished = isArticlePublished(doc);
  return <ArticleLayout doc={doc} category={category} related={related} isPublished={isPublished} />;
}
