import type { Line } from "./calls";

export const speakers: Record<Line["speaker"], string> = { applicant: "Applicant", recruiter: "Recruiter", unknown: "Unknown speaker" };

export const toText = (lines: Line[]) => lines.map((l) => `${speakers[l.speaker]}: ${l.text}`).join("\n");

export const plain = (value: string) => ` ${value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** Checks quotes against a file. Ignores spaces, because the text of a PDF often runs words together, as in "Luis YoungJourneyman". */
export function contains(text: string) {
  const squash = (value: string) => plain(value).replaceAll(" ", "");
  const whole = squash(text);
  return (quote: string) => squash(quote).length > 2 && whole.includes(squash(quote));
}

/**
 * Finds the lines that contain the AI's quotes. One the AI got wrong matches nothing, so it proves nothing.
 * A single word is too common to count unless it was the whole reply.
 */
export function quoteFinder<T extends Line>(lines: T[]) {
  const spoken = lines.map((l) => plain(l.text));
  return (quotes: string[]) => {
    const found = quotes.map((q) => plain(q.replace(/^(Applicant|Recruiter|Unknown speaker):/, ""))).filter((q) => q.trim());
    return lines.filter((_, i) => found.some((q) => (q.trim().includes(" ") ? spoken[i].includes(q) : spoken[i] === q)));
  };
}
