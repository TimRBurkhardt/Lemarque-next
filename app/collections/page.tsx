import type { Metadata } from "next";
import { collections } from "@/lib/collections";
import { buildNextImageUrl } from "@/lib/image-preload";
import { CollectionsPageClient } from "./collections-client";

export const metadata: Metadata = {
  title: "Collections",
  description:
    "Explore all LEMARQUE collections. Handcrafted leather goods, avant-garde outerwear, and unique accessories.",
  openGraph: {
    title: "Collections | LEMARQUE",
    description:
      "Explore all LEMARQUE collections. Handcrafted leather goods, avant-garde outerwear, and unique accessories.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Collections | LEMARQUE",
  },
};

export default function CollectionsPage() {
  const firstCollection = collections[0];
  const preloadSrcs = [
    (firstCollection.browseImage ?? firstCollection.heroImage).src,
    ...firstCollection.images.slice(0, 3).map((img) => img.src),
  ].filter(Boolean);

  return (
    <>
      {preloadSrcs.map((src) => (
        <link
          key={src}
          rel="preload"
          as="image"
          href={buildNextImageUrl(src)}
          fetchPriority="high"
        />
      ))}
      <CollectionsPageClient />
    </>
  );
}
