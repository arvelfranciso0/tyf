import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

/** Rebuilds cached pages for a tag; called by the API after content changes. */
export async function POST(request: Request) {
  const { tag, secret } = (await request.json().catch(() => ({}))) as { tag?: string; secret?: string };
  if (!secret || secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid secret" } }, { status: 401 });
  }
  if (!tag) {
    return NextResponse.json({ error: { code: "VALIDATION", message: "Missing tag" } }, { status: 400 });
  }
  revalidateTag(tag, "max");
  return NextResponse.json({ revalidated: tag });
}
