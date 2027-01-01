'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { MOCK_TEMPLES } from '@/lib/mock-data';
import { templeService } from '@/lib/supabase-service';
import { Temple } from '@/lib/types';
import { MapPin, ShieldCheck, Heart, Sparkles } from 'lucide-react';
import Link from 'next/link';

// Approximate geographic viewBox bounds for the stylized India SVG (0..600 x 0..660)
const INDIA_BOUNDS = {
  minLon: 68.0,
  maxLon: 97.5,
  minLat: 6.5,
  maxLat: 37.5,
};

function projectLatLon(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - INDIA_BOUNDS.minLon) / (INDIA_BOUNDS.maxLon - INDIA_BOUNDS.minLon)) * 560 + 20;
  const y = ((INDIA_BOUNDS.maxLat - lat) / (INDIA_BOUNDS.maxLat - INDIA_BOUNDS.minLat)) * 620 + 20;
  return { x, y };
}

const CITY_COORDS: Record<string, [number, number]> = {
  penugonda: [16.66, 81.74],
  guntur: [16.3, 80.43],
  vijayawada: [16.51, 80.65],
  tirupati: [13.63, 79.42],
  visakhapatnam: [17.69, 83.22],
  vizag: [17.69, 83.22],
  hyderabad: [17.39, 78.49],
  yadadri: [17.59, 78.95],
  warangal: [17.97, 79.59],
  bengaluru: [12.97, 77.59],
  bangalore: [12.97, 77.59],
  mysuru: [12.3, 76.64],
  chennai: [13.08, 80.27],
  madurai: [9.93, 78.12],
  mumbai: [19.08, 72.88],
  pune: [18.52, 73.86],
  delhi: [28.61, 77.21],
  kolkata: [22.57, 88.36],
  ahmedabad: [23.02, 72.57],
  jaipur: [26.91, 75.79],
  varanasi: [25.32, 82.97],
  ayodhya: [26.79, 82.2],
  bhubaneswar: [20.3, 85.82],
  kochi: [9.93, 76.27],
};

const STATE_COORDS: Record<string, [number, number]> = {
  'andhra pradesh': [15.91, 79.74],
  telangana: [17.8, 79.0],
  karnataka: [14.5, 76.0],
  'tamil nadu': [11.13, 78.66],
  kerala: [10.85, 76.27],
  maharashtra: [19.75, 75.71],
  gujarat: [22.26, 71.19],
  rajasthan: [27.02, 74.22],
  'uttar pradesh': [26.85, 80.95],
  'madhya pradesh': [22.97, 78.66],
  odisha: [20.95, 85.1],
  'west bengal': [22.99, 87.86],
  delhi: [28.61, 77.21],
};

const STATE_CODES: Record<string, string> = {
  'andhra pradesh': 'AP',
  telangana: 'TS',
  karnataka: 'KA',
  'tamil nadu': 'TN',
  kerala: 'KL',
  maharashtra: 'MH',
  gujarat: 'GJ',
  rajasthan: 'RJ',
  'uttar pradesh': 'UP',
  'madhya pradesh': 'MP',
  odisha: 'OD',
  'west bengal': 'WB',
  delhi: 'DL',
  bihar: 'BR',
  punjab: 'PB',
  haryana: 'HR',
  assam: 'AS',
  goa: 'GA',
};

function getStateCode(state?: string): string {
  if (!state) return '';
  const key = state.trim().toLowerCase();
  return STATE_CODES[key] || state.slice(0, 2).toUpperCase();
}

function getTempleCoords(temple: Temple, index: number): { x: number; y: number } {
  const cityKey = (temple.city || '').trim().toLowerCase();
  const stateKey = (temple.state || '').trim().toLowerCase();

  if (cityKey && CITY_COORDS[cityKey]) {
    const [lat, lon] = CITY_COORDS[cityKey];
    return projectLatLon(lat, lon);
  }
  if (stateKey && STATE_COORDS[stateKey]) {
    const [lat, lon] = STATE_COORDS[stateKey];
    // Slight deterministic offset so multiple temples in same state don't overlap identically
    const offsetLat = ((index % 3) - 1) * 0.6;
    const offsetLon = ((index % 2) === 0 ? -1 : 1) * 0.5;
    return projectLatLon(lat + offsetLat, lon + offsetLon);
  }
  // Safe fallback inside central India
  return projectLatLon(19.5 + (index % 3) * 1.2, 78.5 + (index % 4) * 1.1);
}

// Stylized recognizable outline of India (in 0..600 x 0..660 viewBox)
const INDIA_OUTLINE_PATH = `
  M 192 48
  L 220 35 L 252 46 L 268 78 L 288 94 L 270 118 L 256 138
  L 280 158 L 306 184 L 348 214 L 392 224 L 418 228
  L 426 206 L 444 202 L 456 226 L 472 226 L 502 214 L 542 192
  L 568 206 L 570 232 L 544 248 L 528 282 L 512 316 L 496 300
  L 484 268 L 460 264 L 442 292 L 434 328 L 402 356 L 372 390
  L 342 418 L 314 452 L 290 486 L 278 526 L 268 572 L 252 606
  L 234 620 L 214 606 L 194 568 L 176 520 L 160 472 L 152 426
  L 142 384 L 116 364 L 78 362 L 62 340 L 82 320 L 58 296
  L 66 266 L 104 242 L 118 204 L 136 168 L 156 136 L 158 98
  L 172 68 Z
`;

export default function InteractiveTempleMap3D() {
  const [temples, setTemples] = useState<Temple[]>(MOCK_TEMPLES);
  const [selectedTemple, setSelectedTemple] = useState<Temple>(MOCK_TEMPLES[0]);

  useEffect(() => {
    let isMounted = true;
    templeService
      .getAllTemples()
      .then((all) => {
        if (isMounted && all && all.length > 0) {
          const visible = all.filter(
            (t) => t.isActive !== false || (t.code || '').toUpperCase() === 'TPL-VASAVI-001'
          );
          if (visible.length > 0) {
            setTemples(visible);
            setSelectedTemple((prev) => visible.find((t) => t.id === prev.id) || visible[0]);
          }
        }
      })
      .catch((err) => {
        console.warn('[Temple Map] Failed to load live temples:', err);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const templeMapNodes = useMemo(() => {
    return temples.map((temple, idx) => {
      const { x, y } = getTempleCoords(temple, idx);
      const stateCode = getStateCode(temple.state);
      const label = temple.city
        ? `${temple.city}${stateCode ? ` (${stateCode})` : ''}`
        : temple.name;
      return {
        temple,
        x,
        y,
        label,
      };
    });
  }, [temples]);

  return (
    <div className="relative w-full bg-gradient-to-b from-stone-900 via-stone-950 to-stone-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-devotional-gold/40 shadow-2xl overflow-hidden">
      {/* Background Ambient Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

      <div className="relative z-10 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div>
            <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold text-xs uppercase tracking-wider border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5" /> INTERACTIVE 3D TEMPLE NETWORK MAP
            </span>
            <h2 className="text-xl sm:text-3xl font-serif font-bold text-amber-300 mt-1">
              Discover Verified Shrines Across India
            </h2>
          </div>
          <span className="text-xs text-amber-100/70">
            Click any glowing marker to inspect shrine details &amp; offerings
          </span>
        </div>

        {/* 3D Map Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-center">
          {/* Map Node Area */}
          <div className="lg:col-span-2 relative h-[320px] sm:h-[420px] bg-stone-950/90 rounded-2xl border border-amber-500/25 p-2 sm:p-4 shadow-inner flex items-center justify-center overflow-hidden">
            {/* Soft radial halo behind India */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(212,175,55,0.12),transparent_65%)] pointer-events-none" />

            {/* Stylized India Map SVG + Connected Shrine Pins */}
            <svg
              viewBox="0 0 600 660"
              className="w-full h-full max-w-[520px] mx-auto select-none"
              role="img"
              aria-label="Interactive map of verified temples across India"
            >
              <defs>
                <linearGradient id="indiaFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3b1520" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#261016" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#1c140e" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="indiaStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f5c95e" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#d4af37" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#e06d29" stopOpacity="0.8" />
                </linearGradient>
                <filter id="mapGlow" x="-15%" y="-15%" width="130%" height="130%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle lat/lon mesh lines */}
              <g stroke="#d4af37" strokeOpacity="0.08" strokeDasharray="3 6">
                <line x1="20" y1="180" x2="580" y2="180" />
                <line x1="20" y1="320" x2="580" y2="320" />
                <line x1="20" y1="460" x2="580" y2="460" />
                <line x1="180" y1="20" x2="180" y2="640" />
                <line x1="320" y1="20" x2="320" y2="640" />
                <line x1="460" y1="20" x2="460" y2="640" />
              </g>

              {/* India Silhouette */}
              <path
                d={INDIA_OUTLINE_PATH}
                fill="url(#indiaFill)"
                stroke="url(#indiaStroke)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                filter="url(#mapGlow)"
              />

              {/* Subtle inner accent border */}
              <text
                x="235"
                y="310"
                textAnchor="middle"
                fill="#d4af37"
                fillOpacity="0.16"
                fontSize="44"
                fontWeight="700"
                fontFamily="serif"
                letterSpacing="10"
              >
                BHARAT
              </text>

              {/* Subtle glowing connection arcs between temples */}
              {templeMapNodes.length > 1 &&
                templeMapNodes.slice(1).map((node, i) => {
                  const prev = templeMapNodes[i];
                  const midX = (prev.x + node.x) / 2;
                  const midY = (prev.y + node.y) / 2 - 22;
                  return (
                    <path
                      key={`arc-${node.temple.id}`}
                      d={`M ${prev.x} ${prev.y} Q ${midX} ${midY} ${node.x} ${node.y}`}
                      fill="none"
                      stroke="#f5c95e"
                      strokeOpacity="0.55"
                      strokeWidth="1.8"
                      strokeDasharray="4 4"
                    />
                  );
                })}

              {/* Interactive Glowing Temple Markers */}
              {templeMapNodes.map((node, idx) => {
                const isSelected = selectedTemple.id === node.temple.id;
                // Offset label vertically to avoid overlap when two shrines are close (e.g., Guntur & Penugonda)
                const labelY = idx % 2 === 0 ? 32 : -22;
                return (
                  <g
                    key={node.temple.id || idx}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedTemple(node.temple)}
                    className="cursor-pointer group"
                    role="button"
                    tabIndex={0}
                    aria-label={`Select ${node.temple.name}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTemple(node.temple);
                      }
                    }}
                  >
                    {/* Outer pulsing halo */}
                    <circle
                      r={isSelected ? 22 : 15}
                      fill={isSelected ? 'rgba(245, 201, 94, 0.25)' : 'rgba(224, 109, 41, 0.22)'}
                      stroke={isSelected ? '#f5c95e' : '#e06d29'}
                      strokeWidth={isSelected ? 2 : 1.2}
                    >
                      {isSelected && (
                        <animate
                          attributeName="r"
                          values="16;26;16"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      )}
                      {isSelected && (
                        <animate
                          attributeName="opacity"
                          values="0.9;0.25;0.9"
                          dur="2s"
                          repeatCount="indefinite"
                        />
                      )}
                    </circle>

                    {/* Core marker pin */}
                    <circle
                      r={isSelected ? 12 : 9.5}
                      fill={isSelected ? '#fbbf24' : '#6b1d2f'}
                      stroke={isSelected ? '#ffffff' : '#f5c95e'}
                      strokeWidth="2"
                    />

                    {/* Temple icon glyph */}
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={isSelected ? '11' : '9'}
                    >
                      🛕
                    </text>

                    {/* Label Pill */}
                    <g transform={`translate(0, ${labelY})`}>
                      <rect
                        x={-54}
                        y={-10}
                        width={108}
                        height={20}
                        rx={6}
                        fill="rgba(18, 16, 15, 0.92)"
                        stroke={isSelected ? '#fbbf24' : 'rgba(212, 175, 55, 0.45)'}
                        strokeWidth={isSelected ? 1.4 : 1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSelected ? '#fde68a' : '#f5d08a'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="sans-serif"
                      >
                        {node.label}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Floating 3D Shrine Info Panel */}
          <div className="bg-stone-900/90 backdrop-blur-md p-4 sm:p-6 rounded-2xl border border-devotional-gold/40 shadow-2xl space-y-3.5 sm:space-y-4 text-xs">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-[10px] uppercase">
              <ShieldCheck className="w-4 h-4 shrink-0" /> VERIFIED TEMPLE DEVASTHANAM
            </div>

            <div>
              <span className="text-[10px] text-amber-300 uppercase font-bold tracking-wider">
                {selectedTemple.deity}
              </span>
              <h3 className="font-serif font-bold text-xl text-white mt-0.5 leading-snug">
                {selectedTemple.name}
              </h3>
              <p className="text-stone-400 text-[11px] mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-devotional-saffron shrink-0" />
                <span>
                  {selectedTemple.city}, {selectedTemple.state} ({selectedTemple.code})
                </span>
              </p>
            </div>

            {selectedTemple.description && (
              <p className="text-stone-300 leading-relaxed text-[11px]">
                {selectedTemple.description}
              </p>
            )}

            <div className="bg-stone-950 p-3 rounded-xl border border-stone-800 space-y-1">
              <span className="text-stone-400 text-[10px]">Trust Registration No:</span>
              <p className="font-mono text-amber-300 font-bold text-xs">
                {selectedTemple.registrationNo || 'Verified Trust'}
              </p>
            </div>

            <div className="pt-2 flex gap-2">
              <Link
                href={`/temples/${encodeURIComponent(selectedTemple.id)}`}
                className="flex-1 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-300 font-bold text-center transition-colors"
              >
                View Shrine
              </Link>
              <Link
                href={`/donate?templeId=${encodeURIComponent(selectedTemple.id)}`}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-devotional-saffron to-amber-600 text-white font-bold text-center hover:brightness-110 transition-colors flex items-center justify-center gap-1 shadow-md"
              >
                <Heart className="w-3.5 h-3.5 fill-current" /> Donate Now
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
