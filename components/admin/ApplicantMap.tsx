"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MapPlace } from "@/lib/applicants";
import { formatPlace, type Place } from "@/lib/application";
import { parseFilters, toQuery } from "@/lib/filters";
import { resort } from "@/lib/sorting";
import { areasIn, loadedAreas } from "./zipAreas";

type Props = {
  places: MapPlace[];
  /** Matching applicants whose ZIP code we don't have. */
  missing: number;
  /** The ZIP code in the filters, when we know where it is. */
  near: string | null;
  /** The circle being searched, when that filter is on. */
  around: { lat: number; lon: number; miles: number } | null;
  query: string;
};

/** Free street maps with no key or cookies. Only the area on screen is sent, never anything about an applicant. */
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const USA: [[number, number], [number, number]] = [[-125, 24], [-66, 50]];
const people = (n: number) => (n === 1 ? "1 candidate" : `${n} candidates`);

/** Borders appear from this zoom level. Further out they would be a solid black mass. */
const BORDERS = 8;

/** Numbers go in the middle of each area once its shape has loaded. */
const toPoints = (places: MapPlace[]) => ({
  type: "FeatureCollection" as const,
  features: places.map((p) => ({ type: "Feature" as const, geometry: { type: "Point" as const, coordinates: loadedAreas.get(p.zip)?.middle ?? [p.lon, p.lat] }, properties: { zip: p.zip, count: p.people.length } })),
});

function toAreas(places: MapPlace[]) {
  const filled = new Set(places.map((p) => p.zip));
  return {
    type: "FeatureCollection" as const,
    features: [...loadedAreas].map(([zip, { polygons }]) => ({ type: "Feature" as const, geometry: { type: "MultiPolygon" as const, coordinates: polygons }, properties: { zip, filled: filled.has(zip) } })),
  };
}

function toCircle(around: Props["around"]) {
  const ring = around
    ? Array.from({ length: 73 }, (_, i) => {
        const angle = (i / 72) * 2 * Math.PI;
        const degrees = around.miles / 69.05;
        return [around.lon + (degrees * Math.sin(angle)) / Math.cos((around.lat * Math.PI) / 180), around.lat + degrees * Math.cos(angle)];
      })
    : null;
  return { type: "FeatureCollection" as const, features: ring ? [{ type: "Feature" as const, geometry: { type: "Polygon" as const, coordinates: [ring] }, properties: {} }] : [] };
}

function boundsOf(places: MapPlace[], around: Props["around"]): [[number, number], [number, number]] {
  const points = around ? toCircle(around).features[0].geometry.coordinates[0] : places.map((p) => [p.lon, p.lat]);
  if (!points.length) return USA;
  const [lons, lats] = [points.map((p) => p[0]), points.map((p) => p[1])];
  return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]];
}

export function ApplicantMap({ places, missing, near, around, query }: Props) {
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre>(null);
  const latest = useRef({ places, around });
  const fitted = useRef(query);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [chosen, setChosen] = useState(near);
  // A ZIP code typed into the filters is opened here too.
  const [lastNear, setLastNear] = useState(near);
  if (near !== lastNear) {
    setLastNear(near);
    setChosen(near);
  }
  /** City names for ZIP codes nobody has applied from. */
  const [names, setNames] = useState<Record<string, string>>({});
  const place = places.find((p) => p.zip === chosen);
  const found = place?.people ?? [];

  /** Draws what `latest` and the loaded areas hold now. */
  const draw = useCallback(() => {
    map.current?.getSource<GeoJSONSource>("people")?.setData(toPoints(latest.current.places));
    map.current?.getSource<GeoJSONSource>("areas")?.setData(toAreas(latest.current.places));
  }, []);

  useEffect(() => {
    if (state === "ready") map.current?.setFilter("chosen", ["==", ["get", "zip"], chosen ?? ""]);
    if (!chosen || place || names[chosen]) return;
    const stop = new AbortController();
    fetch(`/api/zip/${chosen}`, { signal: stop.signal })
      .then((r) => r.json() as Promise<Place | null>)
      .then((p) => setNames((before) => ({ ...before, [chosen]: p ? formatPlace(p) : "ZIP code" })))
      .catch(() => {});
    return () => stop.abort();
  }, [chosen, place, names, state]);

  useEffect(() => {
    latest.current = { places, around };
    if (state !== "ready") return;
    draw();
    map.current?.getSource<GeoJSONSource>("around")?.setData(toCircle(around));
    // Moves only when the filters change, so a live update never pulls the map away.
    if (fitted.current !== query) {
      fitted.current = query;
      map.current?.fitBounds(boundsOf(places, around), { padding: 60, maxZoom: 10 });
    }
  }, [places, around, query, state, draw]);

  useEffect(() => {
    let gone = false;
    async function start() {
      const { Map, NavigationControl, setWorkerUrl } = await import("maplibre-gl");
      if (gone || !box.current) return;
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      const m = new Map({
        container: box.current,
        style: STYLE,
        bounds: boundsOf(latest.current.places, latest.current.around),
        fitBoundsOptions: { padding: 60, maxZoom: 10 },
        maxZoom: 15,
        dragRotate: false,
        pitchWithRotate: false,
        // On phones the page scrolls past the map, so moving the map takes two fingers.
        cooperativeGestures: window.matchMedia("(max-width: 63.99rem)").matches,
      });
      map.current = m;
      m.touchZoomRotate.disableRotation();
      m.addControl(new NavigationControl({ showCompass: false }), "top-right");
      m.on("error", ({ error }) => console.error("Map:", error));

      m.on("load", () => {
        m.addSource("around", { type: "geojson", data: toCircle(latest.current.around) });
        m.addLayer({ id: "around-fill", type: "fill", source: "around", paint: { "fill-color": "#000", "fill-opacity": 0.06 } });
        m.addLayer({ id: "around-line", type: "line", source: "around", paint: { "line-color": "#000", "line-width": 1.5, "line-dasharray": [3, 2] } });
        m.addSource("areas", { type: "geojson", data: toAreas(latest.current.places) });
        // Not drawn, but it makes the whole area clickable.
        m.addLayer({ id: "areas", type: "fill", source: "areas", minzoom: BORDERS, paint: { "fill-opacity": 0 } });
        m.addLayer({ id: "borders", type: "line", source: "areas", minzoom: BORDERS, layout: { "line-join": "round" }, paint: { "line-color": "#000", "line-width": ["interpolate", ["linear"], ["zoom"], 8, ["case", ["get", "filled"], 1.5, 0.4], 11, ["case", ["get", "filled"], 2.5, 1]] } });
        m.addLayer({ id: "chosen", type: "line", source: "areas", minzoom: BORDERS, filter: ["==", ["get", "zip"], ""], layout: { "line-join": "round" }, paint: { "line-color": "#000", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 11, 5] } });
        m.addSource("people", { type: "geojson", data: toPoints(latest.current.places), cluster: true, clusterRadius: 40, clusterMaxZoom: BORDERS, clusterProperties: { count: ["+", ["get", "count"]] } });
        m.addLayer({
          id: "people",
          type: "circle",
          source: "people",
          paint: { "circle-color": "#000", "circle-radius": ["step", ["get", "count"], 13, 10, 16, 50, 21, 200, 28], "circle-stroke-color": "#fff", "circle-stroke-width": 2 },
        });
        m.addLayer({
          id: "counts",
          type: "symbol",
          source: "people",
          layout: { "text-field": ["to-string", ["get", "count"]], "text-font": ["Noto Sans Bold"], "text-size": 13, "text-allow-overlap": true },
          paint: { "text-color": "#fff" },
        });
        m.addLayer({
          id: "zips",
          type: "symbol",
          source: "people",
          minzoom: BORDERS + 1,
          filter: ["!", ["has", "point_count"]],
          layout: { "text-field": ["get", "zip"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-offset": [0, 1.9] },
          paint: { "text-color": "#000", "text-halo-color": "#fff", "text-halo-width": 2 },
        });
        const showAreas = async () => {
          if (m.getZoom() < BORDERS - 0.5) return;
          const b = m.getBounds();
          if (await areasIn([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()])) draw();
        };
        const tryAreas = () => showAreas().catch((error) => console.error("ZIP code borders failed:", error));
        m.on("moveend", tryAreas);
        tryAreas();
        m.on("mouseenter", "people", () => { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", "people", () => { m.getCanvas().style.cursor = ""; });
        m.on("click", async (event) => {
          const [feature] = m.queryRenderedFeatures(event.point, { layers: ["people"] });
          if (!feature) return setChosen(m.queryRenderedFeatures(event.point, { layers: ["areas"] })[0]?.properties.zip ?? null);
          if (!feature.properties.cluster) return setChosen(String(feature.properties.zip));
          const zoom = await m.getSource<GeoJSONSource>("people")!.getClusterExpansionZoom(feature.properties.cluster_id);
          m.easeTo({ center: (feature.geometry as unknown as { coordinates: [number, number] }).coordinates, zoom });
        });
        setState("ready");
      });
    }
    start().catch((error) => {
      console.error("Map failed:", error);
      if (!gone) setState("failed");
    });
    const slow = setTimeout(() => setState((s) => (s === "loading" ? "failed" : s)), 20_000);
    return () => {
      gone = true;
      clearTimeout(slow);
      map.current?.remove();
      map.current = null;
    };
  }, [draw]);

  function lookAround(zip: string) {
    const current = parseFilters(new URLSearchParams(window.location.search));
    const next = { ...current, near: zip, page: 1 };
    router.replace(`/admin?${toQuery({ ...next, sorts: resort(current.sorts, current, next) })}`, { scroll: false });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="relative isolate h-[65svh] lg:h-auto lg:min-h-0 lg:flex-1">
        <div ref={box} role="region" aria-label="Map of candidates" className="h-full bg-paper [&_.maplibregl-ctrl-group]:rounded-none! [&_.maplibregl-ctrl-group_button]:rounded-none! [&_.maplibregl-canvas]:grayscale" />
        {state !== "ready" && (
          <p role="status" className="absolute inset-x-0 top-1/2 px-6 text-center text-muted">{state === "loading" ? "Loading the map…" : "The map couldn’t load. Your candidates are all in the list."}</p>
        )}
        {chosen && (
          <section aria-label="Candidates here" className="absolute top-3 left-3 z-10 flex max-h-[45%] lg:max-h-[calc(100%-1.5rem)] w-[min(20rem,calc(100%-4.5rem))] flex-col border border-black bg-white">
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
              <h2 className="font-semibold">{chosen} <span className="block text-sm font-normal text-muted">{place?.name ?? names[chosen] ?? "…"}</span></h2>
              <button type="button" onClick={() => setChosen(null)} className="min-h-8 cursor-pointer text-sm underline underline-offset-4">Close</button>
            </div>
            <p className="px-4 py-3 text-sm font-medium">{found.length ? people(found.length) : /(^|&)(?!view=|near=|within=|sort=)./.test(query) ? "No candidates here match your filters" : "No candidates here yet"}</p>
            <ul className="min-h-0 divide-y divide-line overflow-y-auto border-t border-line px-4 text-sm empty:hidden">
              {found.map((p) => (
                <li key={p.id} className="py-2.5">
                  <Link href={`/admin/applicants/${p.id}${query ? `?${new URLSearchParams({ back: query })}` : ""}`} prefetch={false} className="font-medium wrap-anywhere underline underline-offset-4">{p.name}</Link>
                  <span className="block text-muted">{p.detail}</span>
                </li>
              ))}
            </ul>
            {chosen !== near && <button type="button" onClick={() => lookAround(chosen)} className="min-h-11 shrink-0 cursor-pointer border-t border-line px-4 text-left text-sm font-medium underline-offset-4 hover:underline">Show people near {chosen}</button>}
          </section>
        )}
      </div>
      <p className="shrink-0 py-2 text-sm text-muted">
        Zoom in to see ZIP code borders. The number in each one is how many candidates gave that ZIP code.{missing > 0 && ` ${people(missing)} ${missing === 1 ? "isn’t" : "aren’t"} on the map because we don’t have a ZIP code we can place.`}
      </p>
    </div>
  );
}
