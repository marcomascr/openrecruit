// Email and phone rules, shared by the form in the browser and the checks on the server.

import { text, type Locale } from "./text";

/** Lowercased, so one person always matches the same record. */
export const normalizeEmail = (value: string) => value.trim().toLowerCase();

const LOCAL = /^[^\s@"(),:;<>[\]\\]{1,64}$/;
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/;

/** What's wrong with an email address, in words the person can act on. Null when the format is right. */
export function emailProblem(value: string, locale: Locale = "en"): string | null {
  const say = text[locale].email;
  const email = normalizeEmail(value);
  if (!email) return say.empty;
  if (/\s/.test(email)) return say.space;
  const parts = email.split("@");
  if (parts.length === 1) return say.noAt;
  if (parts.length > 2) return say.manyAt;
  const [local, domain] = parts;
  if (!local) return say.noName;
  if (!domain) return say.noDomain;
  if (!domain.includes(".") || domain.endsWith(".")) return say.noEnding;
  if (email.includes("..")) return say.dots;
  if (email.length > 254 || !LOCAL.test(local) || local.startsWith(".") || local.endsWith(".") || !DOMAIN.test(domain)) {
    return say.format;
  }
  return null;
}

const COMMON = ["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com", "aol.com", "comcast.net", "live.com", "msn.com"];
// Real providers that look like typos of the ones above.
const ALSO_REAL = ["mail.com", "ymail.com", "email.com", "gmx.com", "me.com", "mac.com", "att.net", "aim.com"];

/** True when one added, missing, wrong, or swapped letter separates two words. */
function oneSlipApart(a: string, b: string) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** The address someone probably meant, when the domain looks like a typo. */
export function suggestEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (emailProblem(email)) return null;
  const [local, domain] = email.split("@");
  if (COMMON.includes(domain) || ALSO_REAL.includes(domain)) return null;
  const fixedEnding = domain.replace(/\.(con|cmo|ocm|comm|vom|xom)$/, ".com");
  const match = COMMON.find((d) => d === fixedEnding || oneSlipApart(fixedEnding, d));
  const better = match ?? fixedEnding;
  return better === domain ? null : `${local}@${better}`;
}

/** Digits of a U.S. number without the leading 1, at most 10. Null for numbers from other countries. */
function usDigits(value: string) {
  const text = value.trim();
  const digits = text.replace(/\D/g, "");
  if (text.startsWith("+") && digits && !digits.startsWith("1")) return null;
  // No U.S. area code starts with 1, so a leading 1 is always the country code.
  return digits.replace(/^1/, "").slice(0, 10);
}

/** Formats as much as has been typed: 555, (555) 123, (555) 123-4567. Leaves other countries' numbers alone. */
export function formatPhone(value: string) {
  const digits = usDigits(value);
  if (digits === null) return value;
  if (!digits) return /^\s*\+?1?$/.test(value) ? value.trim() : "";
  if (digits.length <= 3) return digits;
  const [area, exchange, line] = [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)];
  return line ? `(${area}) ${exchange}-${line}` : `(${area}) ${exchange}`;
}

export function phoneProblem(value: string, locale: Locale = "en"): string | null {
  const say = text[locale].phone;
  const digits = usDigits(value);
  if (digits === null) {
    const all = value.replace(/\D/g, "").length;
    return all >= 8 && all <= 15 && value.length <= 40 ? null : say.country;
  }
  if (!digits) return say.empty;
  if (digits.startsWith("0")) return say.area;
  if (digits.length < 10) return say.short;
  return null;
}

/** Digits that are the same however a number was typed: without a U.S. country code or punctuation. */
export const phoneKey = (value: string) => usDigits(value) ?? value.replace(/\D/g, "");

/** The international form phone systems use, such as +15551234567. */
export function e164(value: string) {
  const us = usDigits(value);
  return us === null ? `+${value.replace(/\D/g, "")}` : `+1${us}`;
}
