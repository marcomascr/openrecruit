/** What in an email would tell a contractor who the candidate is, or how to reach them. Null when nothing does. */
export function givesAway(person: { name: string; email: string; phone: string }, words: string): string | null {
  const plain = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
  const text = plain(words);
  if (text.includes(plain(person.email))) return "email address";
  const phone = person.phone.replace(/\D/g, "").slice(-10);
  // Digits with only phone punctuation between them, so two unrelated numbers never join up.
  if (phone.length >= 7 && (text.match(/\d[\d\s().+-]*\d/g) ?? []).some((run) => run.replace(/\D/g, "").includes(phone))) return "phone number";
  const names = plain(person.name).split(" ");
  const shown = names.length > 1 ? [names.join(" "), `${names[0]} ${names.at(-1)}`] : [];
  if (shown.some((name) => ` ${text.replace(/[^\p{L}\p{N}'-]+/gu, " ")} `.includes(` ${name} `))) return "full name";
  return null;
}
