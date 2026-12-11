// HAnDA: お知らせ（News）。#news タグを付けた Cosense のページを集める。
//
// Cosense 側:
//   - タイトル = お知らせの文（例「Instagramを更新しました」）
//   - 本文に URL だけの行があれば、お知らせを押すとそこへ飛ぶ（SNS の投稿など。新しいタブ）
//     URL が無ければ、そのページ自体（本文）を開く
//   - タグ: #publish #news （日付は #published/2026-11-24。無ければページを作った日）
import { type CollectionEntry, getCollection } from "astro:content";
import { hasTag } from "@cosense-site-kit/theme-utils";
import { handaConfig } from "./config";
import { byNewest } from "./sections";

export const newsTag = () => handaConfig.tags.news || "news";

/** お知らせのページ（新しい順） */
export async function loadNews(): Promise<CollectionEntry<"pages">[]> {
  const tag = newsTag();
  return (await getCollection("pages")).filter((e) => hasTag(e.data.tags, tag)).sort(byNewest);
}

type Inline = { type: string; href?: string; value?: string; children?: Inline[] };
type Block = { type: string; url?: string; children?: Inline[] };
const isWeb = (u?: string) => !!u && /^https?:\/\//i.test(u);

/** お知らせの飛び先：本文の最初の「URL だけの行」。無ければ undefined（ページ自体を開く） */
export function newsLink(entry: CollectionEntry<"pages">): string | undefined {
  for (const b of entry.data.blocks as unknown as Block[]) {
    if (b.type === "embed" && isWeb(b.url)) return b.url;
    if (b.type === "paragraph") {
      const kids = (b.children ?? []).filter((n) => !(n.type === "text" && !(n.value ?? "").trim()));
      if (kids.length === 1 && kids[0].type === "link" && isWeb(kids[0].href)) return kids[0].href;
    }
  }
  return undefined;
}
