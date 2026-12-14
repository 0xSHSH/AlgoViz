import Learn from "./learn";
import { names, idOf } from "@/lib/lab/lessons";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { lesson } = await searchParams;
  return <Learn key={lesson} initial={names.find((n) => idOf(n) === lesson)} />;
}
