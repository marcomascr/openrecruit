import { getCloudflareContext } from "@opennextjs/cloudflare";
import Link from "next/link";
import { ApplicantTable } from "@/components/admin/ApplicantTable";
import { ApplicantMap } from "@/components/admin/ApplicantMap";
import { Board } from "@/components/admin/Board";
import { FilterBar } from "@/components/admin/FilterBar";
import { MatchJob } from "@/components/admin/MatchJob";
import { PageHeader } from "@/components/admin/PageHeader";
import { SortPanel } from "@/components/admin/SortPanel";
import { exportApplicants, listApplicants, mapApplicants, type ListedApplicant } from "@/lib/applicants";
import { statuses, type Status } from "@/lib/application";
import { requireAdmin } from "@/lib/auth";
import { PAGE_SIZE, parseFilters, toQuery, views, type Filters, type View } from "@/lib/filters";
import { formatDay } from "@/lib/format";
import { countKeywords } from "@/lib/keywords";
import { canSort, sortNames, type SortKey } from "@/lib/sorting";
import { lookupZip } from "@/lib/zip";
import { zipPoint } from "@/lib/zip-distance";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** The most cards a column shows. */
const BOARD_SIZE = 60;

function daysAgo(at: string) {
  const days = Math.floor((Date.now() - Date.parse(at)) / 86_400_000);
  return days < 1 ? "Today" : days === 1 ? "1 day here" : `${days} days here`;
}

export default async function Applicants({ searchParams }: Props) {
  await requireAdmin();
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) for (const v of [value ?? []].flat()) params.append(key, v);

  const { DB } = getCloudflareContext().env;
  const filters = parseFilters(params);
  const { applicants, total, stateCounts, statusCounts, linkSources } = await listApplicants(DB, filters);
  const map = filters.view === "map" ? await mapApplicants(DB, filters) : null;
  const board = filters.view === "board" ? await exportApplicants(DB, filters) : null;
  const keywordCounts = await countKeywords(DB);
  const matchedOf = (a: ListedApplicant) => a.keywords.filter((w) => filters.keywords.some((k) => k.toLowerCase() === w.toLowerCase()));
  const center = filters.near && zipPoint(filters.near);
  const query = toQuery(filters);
  const href = (change: Partial<Filters>) => {
    const q = toQuery({ ...filters, page: 1, ...change });
    return q ? `/admin?${q}` : "/admin";
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // On computers this fills the window, and only the list scrolls.
  return (
    <div className="min-w-0 pb-6 lg:flex lg:h-dvh lg:flex-col lg:pb-0">
      <PageHeader title={<>Candidates <span className="font-normal text-muted tabular-nums">{total.toLocaleString("en-US")}</span></>}>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/calls" prefetch={false} className="py-2 text-[0.8125rem] underline underline-offset-4">Scheduled calls</Link>
          <nav aria-label="View" className="flex text-[0.8125rem] font-medium">
            {(Object.keys(views) as View[]).map((view) => (
              <Link key={view} href={href({ view })} prefetch={false} scroll={false} aria-current={filters.view === view ? "page" : undefined} className="-ml-px inline-flex min-h-9 items-center border border-black px-3.5 first:ml-0 hover:bg-paper aria-[current]:bg-black aria-[current]:text-white">
                {views[view]}
              </Link>
            ))}
          </nav>
          <Link href="/admin/applicants/new" prefetch={false} className="inline-flex min-h-9 items-center border border-black bg-black px-3.5 text-[0.8125rem] font-medium text-white transition-colors hover:bg-white hover:text-black">
            Add candidate
          </Link>
          <MatchJob />
          <a href={`/admin/export?${query}`} className="inline-flex min-h-9 items-center border border-black px-3.5 text-[0.8125rem] font-medium transition-colors hover:bg-black hover:text-white">
            Export
          </a>
        </div>
      </PageHeader>

      <FilterBar filters={filters} statusCounts={statusCounts} stateCounts={stateCounts} nearPlace={filters.near ? lookupZip(filters.near) : null} linkSources={linkSources} keywordCounts={keywordCounts} />

      {!map && <SortPanel sorts={filters.sorts} near={filters.near} keywords={filters.keywords} match={filters.match} />}

      {/* A different list starts at the top with nothing selected. Live updates leave both alone, and the map stays open. */}
      <div key={filters.view === "list" ? query : filters.view} className={`${map || board ? "mt-3 " : ""}px-4 sm:px-6 lg:relative lg:min-h-0 lg:flex-1 lg:scroll-pt-14 lg:overflow-y-auto lg:overscroll-contain`}>
        {map ? (
          <ApplicantMap {...map} near={center ? filters.near : null} around={center ? { ...center, miles: filters.within } : null} query={query} />
        ) : board ? (
          <Board
            query={query}
            columns={(Object.keys(statuses) as Status[]).filter((s) => !filters.status || s === filters.status).map((status) => {
              const people = board.filter((a) => a.status === status);
              return { status, total: people.length, href: href({ status, view: "list" }), cards: people.slice(0, BOARD_SIZE).map((a) => ({ ...a, matched: matchedOf(a), since: daysAgo(a.statusSince) })) };
            })}
          />
        ) : applicants.length ? (
          <ApplicantTable
            query={query}
            sorts={filters.sorts}
            near={filters.near}
            wanted={filters.keywords.length}
            sortHrefs={Object.fromEntries(
              (Object.keys(sortNames) as SortKey[]).filter((key) => canSort(key, filters)).map((key) => {
                // The first click sorts the usual way, and the next one turns it round.
                const [first] = filters.sorts;
                const dir = first.key === key ? (first.dir === "asc" ? "desc" : "asc") : sortNames[key].usual;
                return [key, href({ sorts: [{ key, dir }] })];
              }),
            ) as Record<SortKey, string>}
            applicants={applicants.map((a) => ({ ...a, matched: matchedOf(a), applied: formatDay(a.createdAt), called: a.lastCall && formatDay(a.lastCall) }))}
          />
        ) : (
          <p className="py-16 text-muted">
            {total ? "There’s nothing on this page." : query ? "No candidates match these filters." : "No one has applied yet. New applications appear here."}
          </p>
        )}
      </div>

      {filters.view === "list" && pages > 1 && (
        <nav aria-label="Pages" className="mt-5 flex items-center gap-5 px-4 text-sm sm:px-6 lg:mt-0 lg:shrink-0 lg:border-t lg:border-line lg:py-2">
          {filters.page > 1 && <Link href={href({ page: Math.min(filters.page - 1, pages) })} prefetch={false} className="py-2 underline underline-offset-4">Previous</Link>}
          <span className="text-muted tabular-nums">Page {filters.page} of {pages}</span>
          {filters.page < pages && <Link href={href({ page: filters.page + 1 })} prefetch={false} className="py-2 underline underline-offset-4">Next</Link>}
        </nav>
      )}
    </div>
  );
}
