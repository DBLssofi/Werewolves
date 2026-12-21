/**
 * The home screen's title in the web app (what iPhones run): exactly the approved preview of 2026-12-20.
 * Browsers can draw the preview's "liquid" filter, which melts letters and drips into one shape with
 * a dark rim and a wet shine. The drips are measured from the real letters, so any title text works.
 * Drips grow in once per app launch; a drop falls from two of them now and then.
 * (Phones running the native app use BloodTitle.tsx, a close copy without the filter.)
 */
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { isRtl } from '@/i18n/direction';
import { color, font } from './theme';

const NS = 'http://www.w3.org/2000/svg';
/** View box: the art's 360-wide grid, tall enough for the falling drops. */
const VIEW_H = 300;
const BASELINES = [96, 152];

/** [letter index, position across the letter, length, width, delay (s), drop falls] per line, as in the preview. */
const SPEC: [number, number, number, number, number, boolean][][] = [
  [
    [0, 0.2, 17, 5.6, 0.4, false],
    [1, 0.84, 25, 6.4, 1.1, true],
    [2, 0.5, 10, 4.4, 1.8, false],
    [4, 0.22, 14, 5.0, 0.9, false],
  ],
  [
    [0, 0.14, 21, 6.0, 0.7, false],
    [1, 0.5, 12, 4.6, 1.5, false],
    [2, 0.58, 28, 6.6, 0.2, true],
    [3, 0.86, 16, 5.2, 1.3, false],
  ],
];

const CSS = `
.bm-drip{transform-box:fill-box;transform-origin:50% 0;animation:bm-grow 5s cubic-bezier(.4,0,.6,1) both}
.bm-fall{animation:bm-fall 7s ease-in infinite}
.bm-still .bm-drip{animation:none}
@keyframes bm-grow{from{transform:scaleY(.08)}to{transform:none}}
@keyframes bm-fall{0%,62%{transform:translateY(0) scale(0);opacity:0}66%{transform:translateY(0) scale(1);opacity:1}88%{transform:translateY(70px) scale(.9,1.15);opacity:1}100%{transform:translateY(110px) scale(.8,1.2);opacity:0}}
@media (prefers-reduced-motion: reduce){.bm-drip,.bm-fall{animation:none}.bm-fall{display:none}}
`;

let dripsHaveGrown = false;

function addDrip(into: SVGGElement, x: number, y: number, len: number, w: number, delay: number, falls: boolean) {
  const r = w * 0.52;
  const n = w * 0.2;
  const d = `M${x - w * 1.5} ${y} C${x - w * 0.5} ${y} ${x - n * 1.3} ${y + len * 0.12} ${x - n} ${y + len * 0.4}
    L${x - n * 0.9} ${y + len - r * 1.5} C${x - n * 0.9} ${y + len - r} ${x - r} ${y + len - r * 0.9} ${x - r} ${y + len}
    A${r} ${r * 1.05} 0 0 0 ${x + r} ${y + len}
    C${x + r} ${y + len - r * 0.9} ${x + n * 0.9} ${y + len - r} ${x + n * 0.9} ${y + len - r * 1.5}
    L${x + n} ${y + len * 0.4} C${x + n * 1.3} ${y + len * 0.12} ${x + w * 0.5} ${y} ${x + w * 1.5} ${y} Z`;
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('class', 'bm-drip');
  g.style.animationDelay = `${delay}s`;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  g.appendChild(p);
  into.appendChild(g);
  if (falls) {
    const f = document.createElementNS(NS, 'g');
    f.setAttribute('class', 'bm-fall');
    f.style.animationDelay = `${delay + 5}s`;
    f.style.transformOrigin = `${x}px ${y + len}px`;
    const q = document.createElementNS(NS, 'path');
    q.setAttribute(
      'd',
      `M${x} ${y + len + r * 0.6} c${-r * 0.2} ${r * 0.9} ${-r * 0.9} ${r * 1.3} ${-r * 0.9} ${r * 2.1} a${r * 0.9} ${r * 0.9} 0 0 0 ${r * 1.8} 0 c0 ${-r * 0.8} ${-r * 0.7} ${-r * 1.2} ${-r * 0.9} ${-r * 2.1}Z`,
    );
    f.appendChild(q);
    into.appendChild(f);
  }
}

export function BloodTitle(props: { lines: [string, string]; tagline: string; width: number }) {
  const lineRefs = [useRef<SVGTextElement>(null), useRef<SVGTextElement>(null)];
  const dripsRef = useRef<SVGGElement>(null);
  const rootRef = useRef<SVGSVGElement>(null);
  const [l0, l1] = props.lines;

  useEffect(() => {
    let cancelled = false;
    const still = dripsHaveGrown;
    dripsHaveGrown = true;
    // Measure the letters once the title font is ready, then hang the drips under them.
    void document.fonts.ready.then(() => {
      const into = dripsRef.current;
      if (cancelled || !into) return;
      into.replaceChildren();
      rootRef.current?.classList.toggle('bm-still', still);
      SPEC.forEach((line, li) => {
        const text = lineRefs[li]?.current;
        if (!text) return;
        const count = text.getNumberOfChars();
        for (const [i, fx, len, w, delay, falls] of line) {
          if (i >= count) continue;
          const b = text.getExtentOfChar(i);
          addDrip(into, b.x + b.width * fx, (BASELINES[li] ?? 0) - 4, len, w, delay, falls);
        }
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l0, l1]);

  return (
    <View accessible accessibilityRole="header" accessibilityLabel={props.lines.join(' ')} pointerEvents="none">
      <svg ref={rootRef} width={props.width} height={(props.width * VIEW_H) / 360} viewBox={`0 0 360 ${VIEW_H}`} aria-hidden style={{ overflow: 'visible' }}>
        <style>{CSS}</style>
        <defs>
          <linearGradient id="bm-blood" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="200">
            <stop offset="0" stopColor="#D23A30" />
            <stop offset=".3" stopColor="#A51B1A" />
            <stop offset=".6" stopColor="#7A0E12" />
            <stop offset="1" stopColor="#4E070B" />
          </linearGradient>
          {/* Melts letters and drips into one liquid shape, then gives it a dark rim and a wet shine. */}
          <filter id="bm-liquid" x="-10%" y="-10%" width="120%" height="140%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="b" />
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
            <feMorphology in="goo" operator="dilate" radius="1.8" result="fat" />
            <feFlood floodColor={color.buttonInk} />
            <feComposite in2="fat" operator="in" result="rim" />
            <feGaussianBlur in="goo" stdDeviation="2.2" result="hb" />
            <feSpecularLighting in="hb" surfaceScale={5} specularConstant={0.9} specularExponent={28} lightingColor="#FFD9CF" result="spec">
              <fePointLight x={120} y={-60} z={160} />
            </feSpecularLighting>
            <feComposite in="spec" in2="goo" operator="in" result="shine" />
            <feMerge>
              <feMergeNode in="rim" />
              <feMergeNode in="goo" />
              <feMergeNode in="shine" />
            </feMerge>
          </filter>
        </defs>
        <text x={180} y={40} textAnchor="middle" fill={color.selected} style={{ fontFamily: font.display, fontSize: 11, letterSpacing: isRtl() ? 0 : 3 }}>
          {props.tagline}
        </text>
        <g filter="url(#bm-liquid)" fill="url(#bm-blood)">
          <g textAnchor="middle" style={{ fontFamily: font.displayBlack, fontSize: 52, letterSpacing: 4 }}>
            <text ref={lineRefs[0]} x={180} y={BASELINES[0]}>
              {l0}
            </text>
            <text ref={lineRefs[1]} x={180} y={BASELINES[1]}>
              {l1}
            </text>
          </g>
          <g ref={dripsRef} />
        </g>
      </svg>
    </View>
  );
}
