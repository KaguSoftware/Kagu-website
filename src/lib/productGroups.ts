/* Work page grouping: which bucket each case lives in, plus plain-words copy. */

export type GroupId = "apps" | "platforms" | "hosting" | "ai";
export type GroupPiece = "wing" | "ribbon" | "fold" | "all";

export interface GroupMore {
  intro: string;
  items: { title: string; text: string }[];
  note: string;
}

export interface ProductGroup {
  id: GroupId;
  title: string;
  line: string;
  tags: string[];
  piece: GroupPiece;
  emptyNote?: string;
  /** Shown in the group's detail popup on /work. */
  more: GroupMore;
}

/* Text for each group lives in messages (work.groups.<id>); only the
   structure is here. Build the localized list with localizeGroups(t.raw("groups")). */
const groupPieces: { id: GroupId; piece: GroupPiece }[] = [
  { id: "apps", piece: "wing" },
  { id: "platforms", piece: "ribbon" },
  { id: "hosting", piece: "fold" },
  { id: "ai", piece: "all" },
];

export type GroupCopy = Omit<ProductGroup, "id" | "piece">;

export function localizeGroups(copy: Record<GroupId, GroupCopy>): ProductGroup[] {
  return groupPieces.map(({ id, piece }) => ({ id, piece, ...copy[id] }));
}

const caseGroupMap: Record<string, GroupId> = {
  four: "apps",
  upperdeck: "platforms",
  "sabrina-turizm": "platforms",
  "vize-makinesi": "platforms",
  genbuzz: "ai",
};

/** Slug to group id; unknown slugs land in platforms. */
export const caseGroup: Record<string, GroupId> = new Proxy(caseGroupMap, {
  get: (t, k) => (typeof k === "string" ? (t[k] ?? "platforms") : undefined),
});

/**
 * Hand-written one-liner (messages "oneLiners.<slug>", passed in as `known`),
 * else the first sentence of the (English) lede cut to ~6 words.
 */
export function oneLiner(c: { slug: string; lede: string }, known?: string): string {
  if (known) return known;
  const first = (c.lede.split(/(?<=[.!?])\s/)[0] ?? "").trim().replace(/[.!?]+$/, "");
  const words = first.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  return words.slice(0, 6).join(" ") + (words.length > 6 ? "…" : ".");
}
