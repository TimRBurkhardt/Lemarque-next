import type { Metadata } from "next";
import { MalumMinimalCollection } from "@/components/malum-minimal-collection";

export const metadata: Metadata = {
  title: "MALUM — Wall",
  robots: { index: false, follow: true },
  alternates: { canonical: "/collection/malum" },
};
export const dynamicParams = false;
export function generateStaticParams() { return [{ slug: "malum" }]; }

export default function MalumWallPage() {
  return <MalumMinimalCollection />;
}
