// Web ile aynı (apps/web/lib/rich-text.ts): asistan cevabını bloklara ayırır.
export function splitBlocks(text: string): { kind: "p" | "ol" | "ul"; items: string[] }[] {
  const lines = text.replace(/\r/g, "")
    // tek paragrafta sıralanmış maddeler: " 2. **Başlık" ya da " 2. Büyük harf" önünden satır başı
    .replace(/\s+(?=\d{1,2}\.\s+(?:\*\*|[A-ZÇĞİÖŞÜ]))/g, "\n")
    .split("\n").map(l => l.trim());
  const blocks: { kind: "p" | "ol" | "ul"; items: string[] }[] = [];
  for (const line of lines) {
    if (!line) { blocks.push({ kind: "p", items: [] }); continue; }
    const ol = line.match(/^\d{1,2}[.)]\s+(.*)$/), ul = line.match(/^[-•*]\s+(.*)$/);
    const kind = ol ? "ol" : ul ? "ul" : "p";
    const body = ol ? ol[1] : ul ? ul[1] : line;
    const last = blocks[blocks.length - 1];
    if (last && last.kind === kind && (kind !== "p" || last.items.length)) last.items.push(body);
    else blocks.push({ kind, items: [body] });
  }
  return blocks.filter(b => b.items.length);
}
