// HAnDA: トップのお問い合わせ欄の上に出す「ロゴ・PV」。
// handa.config.ts の works.brandPage の Cosense ページ（「ロゴ・PV」）から読む。
//   - PV：動画ファイル（.mp4 など）の URL だけの行 → サイト内で音なし自動再生・繰り返し（最初の 1 本）
//         例 [https://project.handa.city/pv/handa-pv.mp4]。同じ場所に同じ名前の .jpg があれば読み込み中の画像にする
//         動画ファイルが無ければ、YouTube などの URL だけの行 → 大きく埋め込む（最初の 1 本）
//   - ロゴ：1 行に 1 枚で貼った画像 → PV の下に小さく横に並べる（ファイル名 round/square/mark/horizontal から「丸型」などの名前を付ける）
//   - それ以外の文章やタグの行はサイトに出さない。PV もロゴも無ければ欄ごと出ない
import { getCollection } from "astro:content";
import { handaConfig } from "./config";

// このサイト自身の URL（https://project.handa.city/…）で貼ったファイルは、サイト内の場所（/logos/… など）に直して読む。
// こうすると、手元（npm run dev）やプレビューでも、まだ本番に上がっていないロゴ・PV がそのまま表示される
const OWN_HOSTS = ["project.handa.city"];
const local = (u: string) => {
  try {
    const url = new URL(u);
    if (!OWN_HOSTS.includes(url.hostname)) return u;
    return `${import.meta.env.BASE_URL.replace(/\/$/, "")}${url.pathname}${url.search}`;
  } catch {
    return u;
  }
};

type Inline = { type: string; src?: string; href?: string; value?: string; children?: Inline[] };
type Block = { type: string; url?: string; children?: Inline[] };

export async function loadBrand() {
  const title = handaConfig.works?.brandPage?.trim();
  const entry = title ? (await getCollection("pages")).find((e) => e.data.title === title) : undefined;
  if (!entry) return { file: undefined as { src: string; poster: string } | undefined, videos: [] as Block[], logos: [] as { src: string; label?: string }[] };
  const blocks = entry.data.blocks as unknown as Block[];
  // 動画ファイルの URL だけの行（リンクとして読まれる）
  const VIDEO_FILE = /^https?:\/\/\S+\.(mp4|webm|mov)(\?\S*)?$/i;
  let file: { src: string; poster: string } | undefined;
  for (const b of blocks) {
    const href = b.type === "embed" ? b.url : undefined;
    const kids = (b.children ?? []).filter((n) => !(n.type === "text" && !(n.value ?? "").trim()));
    const link = b.type === "paragraph" && kids.length === 1 && kids[0].type === "link" ? kids[0].href : undefined;
    const url = [href, link].find((u) => u && VIDEO_FILE.test(u));
    if (url) { file = { src: local(url), poster: local(url.replace(/\.(mp4|webm|mov)(\?.*)?$/i, ".jpg")) }; break; }
  }
  const videos = file ? [] : blocks.filter((b) => b.type === "embed" && b.url && !VIDEO_FILE.test(b.url)).slice(0, 1);
  const logos: string[] = [];
  const walk = (nodes?: Inline[]) => {
    for (const n of nodes ?? []) {
      if (n.type === "image" && n.src) logos.push(n.src);
      walk(n.children);
    }
  };
  for (const b of blocks) {
    if (b.type === "image" && b.url) logos.push(b.url);
    else walk(b.children);
  }
  // ロゴの名前：ファイル名から（round → 丸型 など）。分からないものは名前なし
  const LABELS: [RegExp, string][] = [[/round|丸/i, "丸型"], [/square|四角/i, "四角型"], [/mark|透過/i, "背景なし"], [/horizontal|横|logo-full/i, "横型"]];
  const labelOf = (u: string) => {
    const name = decodeURIComponent(u.split("/").pop() ?? "");
    return LABELS.find(([re]) => re.test(name))?.[1];
  };
  return { file, videos, logos: [...new Set(logos.map(local))].map((src) => ({ src, label: labelOf(src) })) };
}
