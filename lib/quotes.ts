export const plain = (value: string) => ` ${value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** Checks quotes against a file. Ignores spaces, because the text of a PDF often runs words together, as in "Luis YoungJourneyman". */
export function contains(text: string) {
  const squash = (value: string) => plain(value).replaceAll(" ", "");
  const whole = squash(text);
  return (quote: string) => squash(quote).length > 2 && whole.includes(squash(quote));
}
