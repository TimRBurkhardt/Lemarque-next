import type { Metadata } from "next";
import { MalumStudio } from "@/components/malum-studio";
import { MALUM_DESCRIPTION } from "@/lib/sharing";

export const metadata: Metadata = {
  title: "MALUM",
  description: MALUM_DESCRIPTION,
  alternates: { canonical: "/collection/malum" },
  openGraph: {
    title: "MALUM | LEMARQUE",
    description: MALUM_DESCRIPTION,
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MALUM | LEMARQUE",
    description: MALUM_DESCRIPTION,
  },
};

export default function HomePage() {
  return <MalumStudio />;
}
