import { notFound } from "next/navigation";

// Any unmatched path under a locale lands here so it renders the locale's styled 404.
export default function CatchAll() {
  notFound();
}
