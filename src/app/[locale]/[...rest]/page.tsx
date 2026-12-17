import { notFound } from "next/navigation";

// Every address that is no page, in either language, gets the 404 page of its language (ADR-0006).
export default function CatchAll() {
  notFound();
}
