"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type * as LeafletNS from "leaflet";
import { Info, Layers, LocateFixed, MapPin, Navigation } from "lucide-react";
import type { RankedPropertyResult } from "@/lib/types";
import type { RouteAnchor } from "@/lib/maps/google-maps";
import { formatINR, formatMinutes } from "@/lib/utils";
import { Badge } from "@/components/ui/card";

interface MapProps {
  items: RankedPropertyResult[];
  anchor: RouteAnchor;
  highlightedId?: string | null;
  onSelectProperty?: (id: string) => void;
  heightClass?: string;
  showInspectButton?: boolean;
}

const TILE_STYLES = {
  street: {
    label: "Street",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution:
      'Tiles &copy; Esri &mdash; Source: Esri, TomTom, Garmin, OpenStreetMap contributors',
    filterClass: "ts-tile-street",
  },
  osm: {
    label: "Clean",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    filterClass: "ts-tile-clean",
  },
};

const osrmRouteCache = new Map<string, [number, number][]>();

async function fetchRoadRouteCoords(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  signal: AbortSignal
): Promise<[number, number][] | null> {
  const key = `${fromLat.toFixed(4)},${fromLng.toFixed(4)}->${toLat.toFixed(4)},${toLng.toFixed(4)}`;
  const cached = osrmRouteCache.get(key);
  if (cached) return cached;

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      routes?: Array<{ geometry?: { coordinates?: [number, number][] } }>;
    };
    const coords = data.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) return null;
    const latLngs: [number, number][] = coords.map(([lng, lat]) => [lat, lng]);
    osrmRouteCache.set(key, latLngs);
    return latLngs;
  } catch {
    return null;
  }
}

export function InteractiveBengaluruMap({
  items,
  anchor,
  highlightedId,
  onSelectProperty,
  heightClass = "h-[520px]",
  showInspectButton = true,
}: MapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerRef = useRef<LeafletNS.TileLayer | null>(null);
  const markersLayerRef = useRef<LeafletNS.LayerGroup | null>(null);
  const routeLayerRef = useRef<LeafletNS.LayerGroup | null>(null);

  const [ready, setReady] = useState(false);
  const [tileStyle, setTileStyle] = useState<keyof typeof TILE_STYLES>("street");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeId = selectedId ?? highlightedId ?? items[0]?.property._id ?? null;
  const activeItem = useMemo(
    () => items.find((i) => i.property._id === activeId) ?? items[0] ?? null,
    [items, activeId]
  );

  const isDemo = items.some((i) => i.commute.source !== "google_maps_live");

  useEffect(() => {
    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    async function init() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [anchor.lat, anchor.lng],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      const cfg = TILE_STYLES.street;
      tileLayerRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: 19,
        className: cfg.filterClass,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      routeLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setReady(true);

      // Ensure tiles size correctly once layout settles
      resizeTimer = setTimeout(() => {
        if (!cancelled && mapRef.current) {
          try {
            mapRef.current.invalidateSize();
          } catch {
            // Map removed during unmount
          }
        }
      }, 120);
    }
    void init();

    return () => {
      cancelled = true;
      if (resizeTimer) clearTimeout(resizeTimer);
      if (mapRef.current) {
        try {
          mapRef.current.stop();
          mapRef.current.remove();
        } catch {
          // Ignore leaflet teardown errors
        }
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap tile style without resetting zoom/center
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);
    const cfg = TILE_STYLES[tileStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      className: cfg.filterClass,
    }).addTo(map);
  }, [tileStyle, ready]);

  const itemsKey = useMemo(() => items.map((i) => i.property._id).join(","), [items]);
  const fitAll = () => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    const pts: [number, number][] = [
      [anchor.lat, anchor.lng],
      ...items.map((i) => [i.property.coordinates.lat, i.property.coordinates.lng] as [number, number]),
    ];
    if (pts.length === 1) {
      map.setView(pts[0]!, 14, { animate: true });
      return;
    }
    map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [48, 70],
      paddingBottomRight: [48, 120],
      maxZoom: 15,
      animate: true,
    });
  };

  useEffect(() => {
    if (!ready) return;
    fitAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, anchor.lat, anchor.lng, itemsKey]);

  // Render Anchor + Properly Sized Price Pill Markers
  useEffect(() => {
    const L = leafletRef.current;
    const group = markersLayerRef.current;
    if (!ready || !L || !group) return;
    group.clearLayers();

    const anchorHtml = `
      <div style="display:inline-flex;flex-direction:column;align-items:center;width:max-content;transform:translate(-50%,-50%);pointer-events:auto;">
        <div style="width:36px;height:36px;border-radius:9999px;background:#c88b52;border:3px solid #ffffff;box-shadow:0 6px 18px rgba(16,44,38,0.36);display:flex;align-items:center;justify-content:center;color:#ffffff;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="3 11 22 2 13 21 11 13 3 11"></polygon>
          </svg>
        </div>
        <span style="margin-top:3px;padding:2px 8px;border-radius:9999px;background:#102c26;color:#d8f36a;font-size:10px;font-weight:800;line-height:1.2;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.22);">
          Anchor
        </span>
      </div>`;
    L.marker([anchor.lat, anchor.lng], {
      icon: L.divIcon({
        className: "truestay-anchor-marker",
        html: anchorHtml,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      zIndexOffset: 900,
    }).addTo(group);

    for (const item of items) {
      const isActive = activeItem?.property._id === item.property._id;
      const priceLabel = `₹${(item.cost.trueMonthlyCost / 1000).toFixed(1)}k`;
      const bg = isActive ? "#d8f36a" : "#102c26";
      const fg = isActive ? "#102c26" : "#ffffff";
      const border = isActive ? "2px solid #102c26" : "2px solid #ffffff";
      const scale = isActive ? "scale(1.14)" : "scale(1)";
      const shadow = isActive
        ? "0 8px 22px rgba(16,44,38,0.4)"
        : "0 4px 12px rgba(16,44,38,0.28)";

      const html = `<div style="display:inline-flex;align-items:center;justify-content:center;width:max-content;min-width:52px;padding:5px 11px;border-radius:9999px;background:${bg};color:${fg};border:${border};font-size:11px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap;box-shadow:${shadow};transform:translate(-50%,-50%) ${scale};cursor:pointer;transition:transform 0.15s ease;">${priceLabel}</div>`;

      const marker = L.marker([item.property.coordinates.lat, item.property.coordinates.lng], {
        icon: L.divIcon({
          className: "truestay-price-marker",
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        zIndexOffset: isActive ? 1200 : 250,
      });

      marker.on("click", () => {
        setSelectedId(item.property._id);
        onSelectProperty?.(item.property._id);
      });

      marker.addTo(group);
    }
  }, [ready, items, anchor.lat, anchor.lng, activeItem, onSelectProperty]);

  // Draw real OSRM road route polyline
  useEffect(() => {
    const L = leafletRef.current;
    const group = routeLayerRef.current;
    if (!ready || !L || !group || !activeItem) return;
    group.clearLayers();

    const ctrl = new AbortController();
    const fromLat = activeItem.property.coordinates.lat;
    const fromLng = activeItem.property.coordinates.lng;

    void fetchRoadRouteCoords(fromLat, fromLng, anchor.lat, anchor.lng, ctrl.signal).then((coords) => {
      if (ctrl.signal.aborted || !mapRef.current || !routeLayerRef.current) return;
      group.clearLayers();
      if (coords && coords.length >= 2) {
        L.polyline(coords, { color: "#ffffff", weight: 7, opacity: 0.92, lineCap: "round", lineJoin: "round" }).addTo(group);
        L.polyline(coords, { color: "#102c26", weight: 4, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(group);
      } else {
        L.polyline(
          [
            [fromLat, fromLng],
            [anchor.lat, anchor.lng],
          ],
          { color: "#102c26", weight: 3, dashArray: "6 7", opacity: 0.85 }
        ).addTo(group);
      }
    });

    return () => ctrl.abort();
  }, [ready, activeItem, anchor.lat, anchor.lng]);

  return (
    <div
      className={`truestay-leaflet-map relative w-full ${heightClass} rounded-[26px] border border-[#dfd8c7] bg-[#e6eee9] overflow-hidden shadow-sm`}
    >
      <div ref={containerRef} className="absolute inset-0 z-0 h-full w-full" />

      {/* Top Overlay Controls */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <Badge variant="navy" className="shadow-md pointer-events-auto">
          <MapPin className="h-3 w-3 text-[#d8f36a]" />
          {anchor.label.split(",")[0]}
        </Badge>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setTileStyle((s) => (s === "street" ? "osm" : "street"))}
            title="Switch map style"
            className="inline-flex items-center gap-1 rounded-full border border-[#dfd8c7] bg-white/95 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-[#102c26] shadow-md hover:bg-[#e6eee9] cursor-pointer"
          >
            <Layers className="h-3 w-3" />
            {TILE_STYLES[tileStyle].label}
          </button>
          <button
            type="button"
            onClick={fitAll}
            title="Reset map view"
            className="inline-flex items-center justify-center h-7 w-7 rounded-full border border-[#dfd8c7] bg-white/95 backdrop-blur-md text-[#102c26] shadow-md hover:bg-[#e6eee9] cursor-pointer"
          >
            <LocateFixed className="h-3.5 w-3.5" />
          </button>
          <Badge variant={isDemo ? "amber" : "lime"} className="shadow-md">
            <Info className="h-3 w-3" />
            {isDemo ? "Real Map · Est. Fares" : "Live Routes"}
          </Badge>
        </div>
      </div>

      {/* Bottom Floating Selected Property Card (clear of floating AI launcher) */}
      {activeItem && (
        <div
          className={`absolute bottom-5 left-3.5 z-[400] rounded-2xl border border-[#dfd8c7] bg-white/96 backdrop-blur-md p-3.5 shadow-xl flex items-center justify-between gap-3 ${
            showInspectButton ? "right-16 sm:right-20" : "right-3.5"
          }`}
        >
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-[#102c26] truncate">
              {activeItem.property.title}
            </div>
            <div className="text-xs text-[#5c665f] flex flex-wrap items-center gap-x-2 mt-0.5">
              <span>{activeItem.property.locality}</span>
              <span>·</span>
              <span className="font-extrabold text-[#102c26] tabular-nums">
                {formatINR(activeItem.cost.trueMonthlyCost)}/mo
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#8c5420] font-semibold">
                <Navigation className="h-3 w-3" />
                {formatMinutes(activeItem.commute.durationMinutes)} ({activeItem.commute.distanceKm} km)
              </span>
            </div>
          </div>
          {showInspectButton && (
            <Link
              href={`/properties/${activeItem.property._id}?anchor=${encodeURIComponent(anchor.placeId)}&mode=${encodeURIComponent(activeItem.cost.mode)}`}
              className="shrink-0 rounded-full bg-[#102c26] px-4 py-2 text-xs font-bold text-[#d8f36a] hover:bg-[#1a4037] transition-colors"
            >
              Inspect
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
