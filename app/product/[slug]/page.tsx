import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCollection } from "@/lib/collections";
import { getProduct, products } from "@/lib/products";
import { MalumPiece } from "@/components/malum-piece";
import { collectionHref, malumSelection } from "@/lib/malum/studio";
import { ProductDetailClient } from "./product-detail-client";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ look?: string | string[]; frame?: string }>;
};

export async function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);

  if (!product) {
    return { title: "Piece Not Found" };
  }

  return {
    alternates: { canonical: `/product/${slug}` },
    title: product.name,
    description: product.description,
    openGraph: {
      type: "website",
      siteName: "LEMARQUE",
      url: `/product/${slug}`,
      title: `${product.name} | LEMARQUE`,
      description: product.description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | LEMARQUE`,
      description: product.description,
    },
  };
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const product = getProduct(slug);

  if (!product) {
    notFound();
  }

  const piece = malumSelection.find(item => item.slug === product.slug);
  if (piece) {
    const { look, frame } = await searchParams;
    const selected = piece.photos.find(shot => shot.key === look);
    const returnTo = selected ? collectionHref(piece, selected, frame === "full") : "/collection/malum";
    return <MalumPiece key={piece.slug + (selected?.key ?? "")} piece={piece} productName={product.name}
      initial={selected?.key} returnTo={returnTo} />;
  }

  const collection = getCollection(product.collectionSlug);

  return <ProductDetailClient product={product} collection={collection} />;
}
