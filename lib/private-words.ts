// Things that must not affect hiring. The AI is told to leave them out, and this catches it when it doesn't.
const PRIVATE =
  /\b(wife|husband|spouse|married|divorc\w*|girlfriend|boyfriend|partner|kids?|child(ren)?|sons?|daughters?|bab(y|ies)|mother|father|mom|dad|parents?|famil(y|ies)|pregnan\w*|expecting|surger\w*|sick\w*|ill(ness)?|cancer|disab\w*|injur\w*|hospital\w*|doctors?|medical\w*|medication|health|church|religio\w*|christian|muslim|jewish|years old|my age|visa|green card|immigra\w*|undocumented|citizen\w*|esposa|esposo|marido|casad[oa]|hij[oa]s?|beb[eé]|niñ[oa]s?|madre|padre|mam[aá]|pap[aá]|familia\w*|embaraz\w*|enferm\w*|cirug[ií]a|c[aá]ncer|discapac\w*|lesi[oó]n\w*|m[eé]dic[oa]s?|salud|iglesia|religi\w*|papeles|migra\w*|inmigra\w*|ciudadan\w*|edad)(?![\p{L}])/iu;

/** Keeps only the parts of a sentence that say nothing private. Returns "" when nothing is left. */
export function withoutPrivate(text: string) {
  if (!PRIVATE.test(text)) return text;
  const kept = text
    .split(/(?<=[,.;!?])\s+|\s+(?:so|because|since|and|but|porque|así que|pero|y)\s+/iu)
    .filter((part) => part && !PRIVATE.test(part))
    .map((part) => part.replace(/[,;]$/, "").trim())
    .filter((part) => part.includes(" "));
  // The longest single piece, so a quote is still something they said in one go.
  return kept.sort((a, b) => b.length - a.length)[0] ?? "";
}
