"use client";
import { useMemo } from "react";

export type LiveVisitor = {
  id: string;
  country: string;
  city: string;
  lat: number | null;
  lng: number | null;
  path: string;
  kind: "books" | "crochet" | "site";
  lastSeen: number;
};

// Rough continent outlines (lon/lat) used only to draw a dotted landmass.
// Visitor dots use real geo headers; no location is invented.
const LAND: [number, number][][] = [
  // North America
  [[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-65,50],[-60,46],[-70,42],[-74,39],[-76,35],[-80,32],[-81,26],[-84,30],[-89,30],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-90,14],[-95,16],[-105,20],[-110,24],[-114,29],[-117,33],[-122,37],[-124,46],[-130,54],[-145,60],[-160,58],[-168,66]],
  // South America
  [[-79,9],[-72,12],[-64,10],[-52,5],[-44,-3],[-35,-8],[-39,-15],[-40,-22],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-67,-46],[-69,-52],[-71,-54],[-74,-50],[-73,-44],[-73,-37],[-71,-30],[-70,-20],[-70,-18],[-75,-15],[-79,-8],[-81,-4],[-80,1],[-77,4],[-79,9]],
  // Africa
  [[-6,35],[10,37],[11,34],[20,32],[30,31],[32,31],[35,28],[38,22],[40,15],[43,12],[48,11],[51,12],[48,5],[42,-2],[40,-10],[38,-18],[35,-24],[31,-29],[26,-34],[20,-35],[17,-32],[15,-27],[12,-18],[13,-12],[9,-1],[9,4],[4,6],[-2,5],[-8,5],[-13,8],[-17,15],[-16,21],[-15,27],[-10,31],[-6,35]],
  // Europe
  [[-9,43],[-9,37],[-2,37],[0,39],[3,42],[7,44],[10,44],[12,46],[14,45],[18,40],[16,38],[19,42],[23,36],[23,40],[28,41],[28,45],[23,45],[20,48],[24,50],[28,52],[30,55],[28,59],[24,58],[21,60],[18,56],[12,56],[8,55],[8,57],[5,58],[5,60],[10,62],[14,67],[18,69],[25,71],[32,70],[40,68],[45,68],[40,64],[32,60],[30,55],[24,54],[18,54],[14,54],[8,54],[3,52],[0,51],[-2,50],[-5,48],[-2,44],[-9,43]],
  // Asia
  [[28,41],[36,36],[42,37],[48,30],[50,26],[55,24],[59,22],[61,25],[66,25],[72,20],[76,10],[80,13],[84,19],[88,22],[92,16],[95,16],[98,10],[100,6],[103,1],[104,8],[107,12],[109,15],[106,20],[110,20],[114,22],[118,25],[121,28],[122,31],[120,34],[122,38],[126,40],[130,42],[132,43],[135,45],[138,46],[141,50],[142,54],[140,56],[145,60],[150,60],[156,52],[160,55],[162,60],[158,66],[170,66],[178,66],[170,70],[150,70],[130,72],[110,74],[95,76],[80,73],[66,69],[55,68],[45,68],[40,64],[36,55],[32,52],[30,46],[28,41]],
  // SE Asia islands / Indonesia (rough)
  [[95,5],[100,0],[104,-3],[110,-7],[115,-8],[120,-9],[125,-9],[131,-4],[136,-2],[141,-3],[146,-6],[150,-9],[146,-8],[140,-8],[132,-8],[125,-10],[115,-9],[106,-6],[100,-2],[96,2],[95,5]],
  // Australia
  [[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[132,-32],[135,-35],[138,-36],[140,-38],[145,-38],[147,-38],[150,-37],[153,-32],[153,-27],[151,-24],[149,-20],[146,-19],[143,-15],[142,-11],[141,-13],[141,-17],[136,-15],[136,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20],[114,-22],[113,-22]],
  // UK / Japan / NZ hints
  [[-5,50],[-3,53],[-2,55],[-4,58],[-7,58],[-6,55],[-5,52],[-5,50]],
  [[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,42],[139,38],[136,35],[132,33],[130,31]],
  [[167,-46],[170,-44],[173,-42],[175,-39],[178,-38],[176,-40],[174,-41],[171,-44],[168,-46],[167,-46]],
];

function inPoly(lng: number, lat: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const CENTROIDS: Record<string, [number, number]> = {
  MA: [31.8, -6], US: [39.8, -98.6], GB: [54, -2.5], FR: [46.6, 2.5], DE: [51.1, 10.4],
  ES: [40.2, -3.6], IT: [42.8, 12.8], NL: [52.2, 5.3], BE: [50.6, 4.6], CA: [56.1, -106.3],
  AU: [-25.3, 133.8], IN: [21.1, 78.4], BR: [-14.2, -51.9], MX: [23.6, -102.6], DZ: [28, 2],
  TN: [33.8, 9.6], EG: [26.8, 30.8], SA: [24.6, 45], AE: [24.2, 54.3], TR: [39, 35.2],
  PL: [51.9, 19.1], SE: [62, 15], NO: [64.5, 11.5], DK: [56.2, 10], CH: [46.8, 8.2],
  AT: [47.6, 14.1], PT: [39.6, -8], IE: [53.2, -8.2], JP: [36.2, 138.3], KR: [36.5, 127.9],
  ID: [-2.2, 118], PH: [12.9, 121.8], ZA: [-29, 24.7], NG: [9.6, 8], KE: [0.5, 37.9],
};

export default function LiveMap({ visitors }: { visitors: LiveVisitor[] }) {
  const dots = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    for (let lat = 72; lat >= -56; lat -= 3.2) {
      for (let lng = -178; lng <= 178; lng += 3.2) {
        if (LAND.some((p) => inPoly(lng, lat, p))) {
          out.push({ x: ((lng + 180) / 360) * 100, y: ((78 - lat) / 140) * 100 });
        }
      }
    }
    return out;
  }, []);

  const placed = visitors
    .map((v) => {
      const c = v.lat != null && v.lng != null ? [v.lat, v.lng] : CENTROIDS[v.country];
      if (!c) return null;
      return { v, x: ((c[1] + 180) / 360) * 100, y: ((78 - c[0]) / 140) * 100 };
    })
    .filter(Boolean) as { v: LiveVisitor; x: number; y: number }[];

  return (
    <div className="overflow-hidden rounded-2xl bg-[#2B1A1A]">
      <div className="flex items-center justify-between px-4 pt-3">
        <p className="text-xs font-bold uppercase tracking-widest text-[#C19A3D]">Live visitors</p>
        <p className="flex items-center gap-1.5 text-sm font-bold text-cream">
          <span className={`h-2.5 w-2.5 rounded-full ${visitors.length ? "animate-pulse bg-emerald-400" : "bg-white/25"}`} />
          {visitors.length}
        </p>
      </div>
      <svg viewBox="0 0 100 39" className="block w-full" role="img" aria-label={`Live visitor map, ${visitors.length} online`}>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={(d.y / 100) * 39} r="0.32" fill="#C19A3D" opacity="0.35" />
        ))}
        {placed.map(({ v, x, y }) => (
          <g key={v.id}>
            <circle cx={x} cy={(y / 100) * 39} r="1.6" fill="#34d399" opacity="0.3">
              <animate attributeName="r" values="1;2.2;1" dur="2s" repeatCount="indefinite" />
            </circle>
            <circle cx={x} cy={(y / 100) * 39} r="0.75" fill="#34d399" stroke="#fff" strokeWidth="0.18" />
          </g>
        ))}
      </svg>
      {visitors.length === 0 ? (
        <p className="px-4 pb-3 text-xs text-cream/60">0 live daba</p>
      ) : (
        <ul className="space-y-1 px-4 pb-3">
          {visitors.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-2 text-xs text-cream/85">
              <span className="truncate">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400" />
                {[v.city, v.country].filter(Boolean).join(", ") || "Unknown"}
              </span>
              <span className="shrink-0 text-cream/50">{v.path}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
