import type { Metadata } from "next";
import { NotFoundView } from "@/components/case-study/NotFoundView";

export const metadata: Metadata = { title: "404 · BM® Studio" };

export default function NotFound() {
  return <NotFoundView />;
}
