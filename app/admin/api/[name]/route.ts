import { getCloudflareContext } from "@opennextjs/cloudflare";
import { addCandidate, addNote, adminSignOut, changeStatus, editApplicant, removeApplicants } from "@/app/admin/actions";
import { connectQuo, findAvailability, finishCall, getCalls, makeResume, saveResume, scheduleCall } from "@/app/admin/call-actions";
import { addCompanyNote, closeNeed, recordPlacement, removeCompany, removeNeed, submitCompany, submitNeed, updatePlacement } from "@/app/admin/contractor-actions";
import { emailCandidate, emailProfile } from "@/app/admin/email-actions";
import { importCandidate } from "@/app/admin/import-actions";
import { openInterview } from "@/app/admin/interview-actions";
import { checkLicense, checkLicenses } from "@/app/admin/license-actions";
import { dropFile, dropKeyword, makeKeywords, matchJob, saveKeyword } from "@/app/admin/keyword-actions";
import { sectionIds } from "@/content/orientation/types";
import { ui } from "@/content/orientation/ui";
import { exportApplicants, getApplicant, listApplicants, mapApplicants } from "@/lib/applicants";
import { formatPlace, languageNames, statuses } from "@/lib/application";
import { getSessionEmail } from "@/lib/auth";
import { getCallRecord, upcomingCalls } from "@/lib/calls";
import { companyFields, isStage, licenseNeeds, needFields, parseNeed, placementStages, placeName, stages, type Field } from "@/lib/contractor";
import { getCompany, listCompanies, listOpenNeeds, matchesFor, openCandidates } from "@/lib/contractors";
import { distances, PAGE_SIZE, parseFilters, periods } from "@/lib/filters";
import { today } from "@/lib/format";
import { importSources, type ImportRow } from "@/lib/import";
import { hostsVideo } from "@/lib/interviews";
import { countKeywords, getKeywords } from "@/lib/keywords";
import { states } from "@/lib/licensing";
import { groups } from "@/lib/matching";
import { getOrientation } from "@/lib/orientation";
import { listLicenses, lookUpLicense } from "@/lib/license-check";
import { listPlacements, openNeeds } from "@/lib/placements";
import { callLog, contractorCalls, contractorLines, listeningTo, newTexts, QuoError, whoIs } from "@/lib/quo";
import { getFile } from "@/lib/resume-files";
import { handleSignIn } from "@/lib/sign-in";
import { canEmail, loadSite } from "@/lib/settings";
import { canSort, presets, sortNames, type SortKey } from "@/lib/sorting";
import { heardNames } from "@/lib/source";
import { latestCheck } from "@/lib/tdlr";
import { timeZoneOf } from "@/lib/time-zone";
import { timelineOf } from "@/lib/timeline";
import { lookupZip } from "@/lib/zip";

/**
 * What the Mac app reads and sends. It signs in with the same emailed code and session as the website,
 * and every change goes through the website's own actions, so both follow the same rules.
 */
type Context = { params: Promise<{ name: string }> };

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const missing = () => reply({ message: "This no longer exists." }, 404);
const has = (all: object, name: string) => Object.hasOwn(all, name);

/** A list of choices. Objects lose their order on the way, so this sends pairs. */
const choices = (names: Record<string, string>) => Object.entries(names).map(([value, label]) => ({ value, label }));
const forApp = (fields: Field[]) =>
  fields.map(({ options, ...f }) => ({ ...f, options: options && choices(options).sort((a, b) => Number(a.value) - Number(b.value) || 0) }));

/** Reads something from Quo, and says what went wrong in plain words when it can't. */
async function fromQuo(what: string, read: () => Promise<Response>) {
  try {
    return await read();
  } catch (error) {
    if (!(error instanceof QuoError)) console.error(`Reading ${what} from Quo failed:`, error);
    return reply({ message: error instanceof QuoError ? error.message : "Quo couldn’t be reached. Try again in a minute." }, 502);
  }
}

type View = (params: URLSearchParams, env: CloudflareEnv, admin: string) => Promise<Response>;
const idIn = (params: URLSearchParams, name = "id") => Number(params.get(name)) || 0;

const views: Record<string, View> = {
  /** Who is signed in, and every fixed list of choices. */
  me: async (_, env, admin) => {
    const site = await loadSite(env);
    return reply({
      email: admin,
      statuses: choices(statuses),
      stages: choices(stages),
      placementStages: choices(placementStages),
      states: states.map(({ code, name }) => ({ value: code, label: name })),
      languages: choices(languageNames),
      periods: choices(periods),
      heard: choices(heardNames),
      importSources: choices(importSources),
      distances,
      companyFields: forApp(companyFields()),
      quo: !!env.QUO_API_KEY,
      checksLicenses: true,
      logsCalls: !!env.QUO_API_KEY,
      listsLicenses: true,
      readsTexts: !!env.QUO_API_KEY,
      showsLiveCalls: !!env.QUO_API_KEY,
      emailsContractors: canEmail(env, site),
      hostsVideo,
      showsJobs: true,
      replyTo: canEmail(env, site) ? site.recruiterEmail : null,
    });
  },

  people: async (params, { DB }) => {
    const filters = parseFilters(params);
    const [{ applicants, total, stateCounts, statusCounts, linkSources }, keywordCounts, map, board] = await Promise.all([
      listApplicants(DB, filters),
      countKeywords(DB),
      filters.view === "map" ? mapApplicants(DB, filters) : null,
      filters.view === "board" ? exportApplicants(DB, filters) : null,
    ]);
    const place = filters.near && lookupZip(filters.near);
    return reply({
      people: board ?? applicants,
      total,
      page: filters.page,
      pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
      stateCounts,
      statusCounts,
      linkSources,
      keywordCounts,
      map,
      nearPlace: place ? formatPlace(place) : null,
      sorts: filters.sorts,
      sortNames: (Object.keys(sortNames) as SortKey[]).filter((key) => canSort(key, filters)).map((key) => ({ key, ...sortNames[key] })),
      presets: presets(filters),
    });
  },

  person: async (params, { DB }) => {
    const person = await getApplicant(DB, idIn(params));
    if (!person) return missing();
    const { current, earlier, activity } = person;
    const [{ calls, resume, scheduled, sharedWith }, file, keywords, orientation, placements, needs] = await Promise.all([
      getCallRecord(DB, current.email),
      getFile(DB, current.email),
      getKeywords(DB, current.email),
      getOrientation(DB, current.email),
      listPlacements(DB, { email: current.email }),
      openNeeds(DB),
    ]);
    const heardOn = calls.find((c) => c.availability && c.availability.status !== "unclear");
    return reply({
      person: current,
      place: formatPlace(current),
      timeZone: timeZoneOf(current),
      licenseCheck: latestCheck(activity, current.licenseNumber),
      timeline: timelineOf([current, ...earlier], activity, calls),
      calls: calls.length,
      uncheckedCalls: calls.filter((c) => !c.availability).length,
      availability: heardOn?.availability ? { ...heardOn.availability, at: heardOn.startedAt } : null,
      resume: resume && { ...resume, unreadCalls: calls.filter((c) => !resume.findings.callIds.includes(c.id)).length, missesFile: !!file?.readable && resume.findings.file !== file.uploadedAt },
      scheduled,
      sharedWith,
      file,
      keywords,
      placements,
      openNeeds: needs,
      orientation: orientation && {
        done: orientation.done,
        completedAt: orientation.completedAt,
        unconfirmed: orientation.unconfirmed,
        language: orientation.language === "es" ? "Spanish" : "English",
        sections: sectionIds.map((id) => ({ name: ui.en.sections[id], at: orientation.sections[id] ?? null })),
      },
    });
  },

  calls: async (_, env) => {
    const [calls, listening] = await Promise.all([upcomingCalls(env.DB), listeningTo(env)]);
    return reply({ calls, quo: !env.QUO_API_KEY ? "missing" : listening ? "connected" : "ready", showsCallers: listening === "all" });
  },

  /** Who picked up and who didn't, straight from Quo. */
  "call-log": async (_, env) => {
    try {
      return reply({ people: await callLog(env) });
    } catch (error) {
      if (!(error instanceof QuoError)) console.error("Reading the calls from Quo failed:", error);
      return reply({ message: error instanceof QuoError ? error.message : "Quo couldn’t be reached. Try again in a minute." }, 502);
    }
  },

  /** Who is on the phone right now. */
  "live-call": async (_, env) => {
    const call = process.env.NODE_ENV === "development" ? null : await env.ADMIN_FEED.getByName("main").currentCall();
    return reply({ call: call && (await whoIs(env.DB, call)) });
  },

  /** Texts from candidates that aren't in their notes yet. */
  texts: async (_, env) => {
    try {
      return reply(await newTexts(env));
    } catch (error) {
      if (!(error instanceof QuoError)) console.error("Reading texts from Quo failed:", error);
      return reply({ message: error instanceof QuoError ? error.message : "Quo couldn’t be reached. Try again in a minute." }, 502);
    }
  },

  /** Open jobs at every contractor, with the people who fit best. */
  jobs: async (_, { DB }) => {
    const needs = await listOpenNeeds(DB);
    const people = needs.length ? await openCandidates(DB) : [];
    return reply({
      jobs: needs.map((n) => {
        const matches = matchesFor(n, people);
        return { ...n, place: placeName(n), fits: matches.filter((m) => m.group === "fits").length, best: matches.filter((m) => m.group !== "close").slice(0, 3).map(({ id, name }) => ({ id, name })) };
      }),
    });
  },

  "job-calls": (params, env) => fromQuo("contractor calls", async () => reply({ calls: await contractorCalls(env, idIn(params, "company") || null) })),

  "job-call": (params, env) =>
    fromQuo("a contractor call", async () => {
      const id = params.get("id") ?? "";
      const lines = /^[\w-]{1,100}$/.test(id) ? await contractorLines(env, id, idIn(params, "company")) : null;
      return lines ? reply({ lines }) : missing();
    }),

  /** Who fits a job that isn't saved yet. */
  "job-matches": async (params, { DB }) => {
    const form = new FormData();
    for (const { name } of needFields()) form.set(name, params.get(name) ?? "");
    const parsed = parseNeed(form, lookupZip);
    if ("errors" in parsed) return reply({ people: [], fits: 0, place: "" });
    const matches = matchesFor({ ...parsed.data, id: 0, companyId: 0, closedAt: null }, await openCandidates(DB));
    // "Close" ones miss something, so they come last.
    const order = Object.keys(groups);
    const people = matches.sort((a, b) => order.indexOf(a.group!) - order.indexOf(b.group!)).slice(0, 5);
    return reply({ people, fits: matches.filter((m) => m.group === "fits").length, place: placeName(parsed.data) });
  },

  licenses: async (_, { DB }) => reply({ people: await listLicenses(DB) }),

  /** Checks a number heard on a call before anyone saves it. */
  "license-lookup": async (params, { DB }) => {
    const person = await getApplicant(DB, idIn(params));
    if (!person) return missing();
    try {
      return reply({ check: await lookUpLicense(person.current.name, (params.get("number") ?? "").slice(0, 60)) });
    } catch (error) {
      console.error("Looking up a license failed:", error);
      return reply({ message: "TDLR’s list isn’t answering right now. Try again in a few minutes." }, 502);
    }
  },

  /** Everyone sent to a contractor who is still waiting for an answer. */
  placements: async (_, { DB }) => reply({ placements: await listPlacements(DB, "open") }),

  companies: async (params, { DB }) => {
    const stage = params.get("stage");
    const { companies, counts } = await listCompanies(DB, (params.get("q") ?? "").trim().slice(0, 100), isStage(stage) ? stage : null);
    return reply({ companies: companies.map((c) => ({ ...c, place: placeName(c) })), counts, today: today() });
  },

  company: async (params, { DB }) => {
    const found = await getCompany(DB, idIn(params));
    if (!found) return missing();
    const { company, needs, notes } = found;
    const people = needs.some((n) => !n.closedAt) ? await openCandidates(DB) : [];
    return reply({
      company: { ...company, place: placeName(company) },
      notes,
      placements: await listPlacements(DB, { company: company.id }),
      needs: needs.map((n) => ({ ...n, place: placeName(n), fits: n.closedAt ? 0 : matchesFor(n, people).filter((p) => p.group === "fits").length })),
      fields: forApp(companyFields(company)),
      needFields: forApp(needFields(undefined, company)),
      today: today(),
    });
  },

  need: async (params, { DB }) => {
    const found = await getCompany(DB, idIn(params, "company"));
    const need = found?.needs.find((n) => n.id === idIn(params));
    if (!found || !need) return missing();
    const everyone = await openCandidates(DB);
    const matches = matchesFor(need, everyone);
    return reply({
      company: found.company.name,
      contact: found.company.contact,
      email: found.company.email,
      need: { ...need, place: placeName(need), fits: matches.filter((m) => m.group === "fits").length },
      licenseName: licenseNeeds[need.license],
      groups: (Object.keys(groups) as (keyof typeof groups)[]).map((key) => ({ key, ...groups[key], people: matches.filter((m) => m.group === key) })).filter((g) => g.people.length),
      placements: await listPlacements(DB, { need: need.id }),
      hidden: everyone.length - matches.length,
      everyone: everyone.length,
      fields: forApp(needFields(need)),
    });
  },
};

export async function GET(request: Request, { params }: Context) {
  const { name } = await params;
  const admin = await getSessionEmail("admin");
  if (!admin) return reply({ message: "Signed out" }, 401);
  if (!has(views, name)) return missing();
  return views[name](new URL(request.url).searchParams, getCloudflareContext().env, admin);
}

type Body = Record<string, unknown> & { form?: Record<string, unknown> };
const formOf = (values: Record<string, unknown> = {}) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) for (const v of [value].flat()) if (typeof v === "string") form.append(key, v);
  return form;
};
const num = (value: unknown) => (Number.isSafeInteger(value) ? (value as number) : 0);
const idOrNew = (value: unknown) => num(value) || null;
const str = (value: unknown) => (typeof value === "string" ? value : "");

const actions: Record<string, (b: Body) => Promise<unknown>> = {
  status: (b) => changeStatus(b.ids as number[], str(b.status)),
  "delete-people": (b) => removeApplicants(b.ids as number[]),
  "add-person": (b) => addCandidate({}, formOf(b.form)),
  "edit-person": (b) => editApplicant(num(b.id), {}, formOf(b.form)),
  "check-license": (b) => checkLicense(num(b.id), typeof b.number === "string" ? b.number : undefined),
  "check-licenses": (b) => checkLicenses(b.ids as number[]),
  email: (b) => emailCandidate(num(b.id), str(b.subject), str(b.body)),
  "email-profile": (b) => emailProfile(num(b.person), num(b.company), idOrNew(b.need), str(b.subject), str(b.body), b.agreed === true),
  note: (b) => addNote(num(b.id), formOf({ note: b.text })),
  "get-calls": (b) => getCalls(num(b.id)),
  "check-availability": (b) => findAvailability(num(b.id)),
  "make-resume": (b) => makeResume(num(b.id), b.onlyFirst === true),
  "save-resume": (b) => saveResume(num(b.id), formOf({ body: b.body, intent: b.approve === true ? "approve" : "save" })),
  "schedule-call": (b) => scheduleCall(num(b.id), formOf({ at: b.at, note: b.note, kind: b.kind })),
  "finish-call": (b) => finishCall(num(b.id), b.outcome === "done" ? "done" : "cancel"),
  "connect-quo": () => connectQuo(),
  "make-keywords": (b) => makeKeywords(num(b.id)),
  "add-keyword": (b) => saveKeyword(num(b.id), str(b.word)),
  "drop-keyword": (b) => dropKeyword(num(b.id), str(b.word)),
  "drop-file": (b) => dropFile(num(b.id)),
  "match-job": (b) => matchJob(str(b.text)),
  import: (b) => importCandidate(b.row as ImportRow, str(b.source), b.contacted === true),
  "save-company": (b) => submitCompany(idOrNew(b.id), {}, formOf(b.form)),
  "save-need": (b) => submitNeed(num(b.company), idOrNew(b.id), {}, formOf(b.form)),
  "company-note": (b) => addCompanyNote(num(b.id), formOf({ note: b.text })),
  "close-need": (b) => closeNeed(num(b.id), b.closed === true),
  "delete-need": (b) => removeNeed(num(b.company), num(b.id)),
  "delete-company": (b) => removeCompany(num(b.id)),
  "place": (b) => recordPlacement(num(b.person), num(b.need), str(b.stage)),
  "change-placement": (b) => updatePlacement(num(b.id), b.stage === null ? null : str(b.stage)),
  interview: (b) => openInterview(num(b.id), { spanish: b.spanish === true, fresh: b.fresh === true, start: b.start === true }),
  "sign-out": () => adminSignOut(),
};

/** Where an action wanted to send the browser, or null when it failed for another reason. */
function destination(error: unknown) {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT;") ? digest.split(";")[2] : null;
}

export async function POST(request: Request, { params }: Context) {
  // Another website can't add this header, so it can't use an admin's browser to send anything here.
  if (request.headers.get("x-recruiter-app") !== "mac") return reply({ message: "Forbidden" }, 403);
  const { name } = await params;
  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ message: "Expected JSON" }, 400);

  const signingIn = name === "sign-in";
  if (!signingIn && !(await getSessionEmail("admin"))) return reply({ message: "Signed out" }, 401);
  if (!signingIn && !has(actions, name)) return missing();
  try {
    if (signingIn) {
      const email = str(body.email);
      return reply(await handleSignIn("admin", { step: body.code ? "code" : "email", email }, formOf(body.code ? { intent: "verify", code: body.code } : { email }), true));
    }
    return reply((await actions[name](body)) ?? {});
  } catch (error) {
    // The website opens another page after some changes. The app only needs to know which one.
    const to = destination(error);
    if (to) return reply({ to });
    console.error(`The app's ${name} request failed:`, error);
    return reply({ message: "That didn’t work. Try again." }, 500);
  }
}
