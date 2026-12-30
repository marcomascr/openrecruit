const PARTICLES = new Set(["da", "das", "de", "del", "der", "di", "do", "dos", "du", "e", "la", "las", "los", "van", "von", "y"]);

const capitalize = (word: string) =>
  word
    .toLowerCase()
    .replace(/(^|[^\p{L}])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase())
    .replace(/(^|[^\p{L}])Mc(\p{L})(?=\p{L}{2})/gu, (_, before: string, letter: string) => `${before}Mc${letter.toUpperCase()}`);

/** "alex rivera" and "ALEX RIVERA" become "Alex Rivera". Names typed with care, such as "Ana de la Cruz" or "DeShawn", stay. */
export function formatName(value: string) {
  const name = value.normalize("NFC").trim().replace(/\s+/g, " ");
  const oneCase = name === name.toUpperCase() || name === name.toLowerCase();
  return name
    .split(" ")
    .map((word, i) => {
      if (/^(ii|iii|iv)$/i.test(word) && i > 0) return word.toUpperCase();
      if (oneCase) return capitalize(word);
      if (word === word.toLowerCase()) return PARTICLES.has(word) && i > 0 ? word : capitalize(word);
      // Short ones can be initials, such as "JR Smith".
      return word === word.toUpperCase() && word.replace(/[^\p{L}]/gu, "").length > 2 && !word.includes(".") ? capitalize(word) : word;
    })
    .join(" ");
}
