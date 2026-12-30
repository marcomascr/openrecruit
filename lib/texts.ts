/** A text as Quo gives it. */
export type QuoText = { id: string; from: string; text: string | null; createdAt: string; media?: unknown[] | null };
type Person = { id: number; name: string; phone: string; email: string };
type Note = { email: string; body: string };

/** How a saved text is quoted in a note. The app writes the same words, so a saved text isn't offered again. */
const QUOTED = "They wrote:";
export const isTextNote = (body: string) => body.includes(QUOTED);

/** One entry for each candidate who texted, oldest text first, without the ones already in their notes. */
export function groupTexts(texts: QuoText[], people: Person[], notes: Note[], phoneKey: (phone: string) => string) {
  const byPhone = new Map<string, QuoText[]>();
  for (const t of texts) {
    const key = phoneKey(t.from ?? "");
    if (key.length >= 7) byPhone.set(key, [...(byPhone.get(key) ?? []), t]);
  }
  const known = new Set(people.map((p) => phoneKey(p.phone)));
  const waiting = people.flatMap((p) => {
    const saved = notes.filter((n) => n.email === p.email && isTextNote(n.body)).map((n) => n.body);
    const messages = (byPhone.get(phoneKey(p.phone)) ?? [])
      .map((t) => ({ id: t.id, at: t.createdAt, text: (t.text ?? "").trim().slice(0, 2000), files: t.media?.length ?? 0 }))
      .filter((m) => (m.text || m.files) && !saved.some((body) => body.includes(`[${m.id}]`)))
      .sort((a, b) => a.at.localeCompare(b.at));
    return messages.length ? [{ id: p.id, name: p.name, phone: p.phone, messages }] : [];
  });
  return {
    people: waiting.sort((a, b) => b.messages.at(-1)!.at.localeCompare(a.messages.at(-1)!.at)),
    /** Numbers that aren't on the list, so a text that can't be matched isn't a mystery. */
    others: [...byPhone.keys()].filter((key) => !known.has(key)).length,
  };
}
