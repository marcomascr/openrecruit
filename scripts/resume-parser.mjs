// Finds contact details in the text of a resume. Anything it isn't sure of is left empty, never guessed.

const STATES = Object.fromEntries(
  "AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming"
    .split(",").map((s) => [s.slice(0, 2), s.slice(3)]),
);
const HEADING = /^\W*(professional |work |career |technical |key |core |relevant |employment |job |personal )*(summary|objective|profile|about( me)?|skills|competencies|experience|employment|history|education|training|certifications?|licenses?|qualifications|references)\b[^@\d]{0,30}$/i;
const letters = (text) => text.normalize("NFD").replace(/[^\p{L}]/gu, "").toLowerCase();
const titled = (name) => (name === name.toUpperCase() || name === name.toLowerCase() ? name.toLowerCase().replace(/(^|[\s'’-])\p{L}/gu, (c) => c.toUpperCase()) : name);

/** "ResumeDevonHamilton (1).pdf" to "Devon Hamilton". Empty when the file name holds no full name. */
export function nameFromFile(file) {
  const words = file
    .replace(/\.\w+$/, "")
    .replace(/resume|\bcv\b|\(\d+\)|\d+/gi, " ")
    .replace(/[_.,-]+/g, " ")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.length >= 2 && words.length <= 5 ? titled(words.join(" ")) : "";
}

function findName(top, file) {
  const fromFile = nameFromFile(file);
  // The resume has the right spacing and accents. The file name says which line is the name.
  for (const line of top) for (const part of [line, ...line.split(/\s{2,}|[|•·]/)]) if (fromFile && letters(part) === letters(fromFile)) return titled(part.trim().replace(/\s+/g, " "));
  if (fromFile) return fromFile;
  const first = top.find((line) => line)?.split(/\s{2,}|[|•·,]/)[0].trim() ?? "";
  return /^\p{L}[\p{L}.'’-]*(\s+\p{L}[\p{L}.'’-]*){1,3}$/u.test(first) && !/\b(resume|curriculum|electrician|page)\b/i.test(first) ? titled(first) : "";
}

function findPlace(top) {
  const names = Object.values(STATES).join("|");
  // Codes need a comma or a ZIP code beside them, because "IN" and "OR" are also words.
  const place = new RegExp(`(?:^|[^\\p{L}])([\\p{L}][\\p{L} .'-]*?)?(,\\s*|\\s+)(${Object.keys(STATES).join("|")}|${names})\\b[.,]?(?:\\s+(\\d{5})(?:-\\d{4})?\\b)?`, "u");
  for (const line of top) {
    if (line.includes("@") && !/[|•·]|\s{2,}/.test(line)) continue;
    for (const part of line.split(/\s*[|•·]\s*|\s{2,}/)) {
      const match = part.match(place);
      if (!match) continue;
      const [, city, gap, found, zip] = match;
      if (!zip && !gap.includes(",")) continue;
      const state = STATES[found] ? found : Object.keys(STATES).find((code) => STATES[code] === found);
      // With a street in front, the city can't be told apart from it.
      return { city: city && !/\d/.test(part.slice(0, part.indexOf(found))) ? titled(city.trim()) : null, state, zip: zip ?? null };
    }
  }
  return { city: null, state: null, zip: null };
}

/** Schools and past jobs have addresses and phone numbers too, so the place only comes from above the first heading. */
export function parseResume(text, file) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/[\u200b\u00ad\ufeff]/g, "").trim());
  const heading = lines.findIndex((l) => HEADING.test(l));
  const top = lines.slice(0, heading > 0 ? Math.min(heading, 20) : 12);
  const search = (pattern) => (top.join("\n").match(pattern) ?? text.match(pattern))?.[0] ?? null;
  return {
    name: findName(top, file) || null,
    email: search(/[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/i)?.toLowerCase() ?? null,
    phone: search(/(?<![\d.])(?:\+?1[ .-]*)?\(?[2-9]\d{2}\)?[ .–-]*\d{3}[ .–-]*\d{4}(?!\d)/),
    ...findPlace(top),
  };
}
