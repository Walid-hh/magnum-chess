import type { CSSProperties } from 'react';

/** Gradient stop coloured by an App Theme token, so the artwork re-tints without re-rendering. */
function Stop({ token, opacity = 1, offset = 0 }: StopProps) {
  const style: CSSProperties = { stopColor: `var(${token})`, stopOpacity: opacity };
  return <stop offset={offset} style={style} />;
}

interface StopProps {
  token: `--${string}`;
  opacity?: number;
  offset?: number;
}

const edge = (token: `--${string}`, opacity: number): CSSProperties => ({
  fill: 'none',
  stroke: `var(${token})`,
  strokeOpacity: opacity,
});

const fill = (gradient: string): string => `url(#hub-art-${gradient})`;

/**
 * Decorative faceted Knight and Pawn behind the Training Hub hero. The two pieces are tilted away
 * from each other and never overlap.
 */
export function TrainingHubArtwork() {
  return (
    <div className="hub-art" data-testid="training-hub-artwork" aria-hidden="true">
      <svg viewBox="0 0 610 332" focusable="false">
        <defs>
          <linearGradient id="hub-art-stone" x2="85%" y2="95%">
            <Stop token="--art-facet-hi" opacity={0.64} />
            <Stop token="--art-shadow" opacity={0.89} offset={0.42} />
            <Stop token="--art-facet-mid" opacity={0.55} offset={0.75} />
            <Stop token="--art-facet-lo" opacity={0.7} offset={1} />
          </linearGradient>
          <linearGradient id="hub-art-warm" x2="80%" y2="110%">
            <Stop token="--art-facet-hi" opacity={0.72} />
            <Stop token="--art-facet-hi" opacity={0.04} offset={1} />
          </linearGradient>
          <linearGradient id="hub-art-cool" x1="100%" y1="15%" x2="10%" y2="95%">
            <Stop token="--art-facet-mid" opacity={0.72} />
            <Stop token="--art-facet-lo" opacity={0.25} offset={1} />
          </linearGradient>
          <linearGradient id="hub-art-bevel" x2="0%" y2="100%">
            <Stop token="--art-facet-hi" opacity={0.55} />
            <Stop token="--art-facet-mid" opacity={0.4} offset={0.26} />
            <Stop token="--art-shadow" opacity={0.32} offset={1} />
          </linearGradient>
          <radialGradient id="hub-art-ambient">
            <Stop token="--accent" opacity={0.2} />
            <Stop token="--accent" opacity={0} offset={1} />
          </radialGradient>
          <radialGradient id="hub-art-ground">
            <Stop token="--accent-soft" />
            <Stop token="--accent-soft" opacity={0} offset={1} />
          </radialGradient>
        </defs>

        <ellipse cx="200" cy="160" rx="198" ry="158" fill={fill('ambient')} />
        <ellipse cx="480" cy="196" rx="126" ry="132" fill={fill('ambient')} />
        <ellipse cx="190" cy="288" rx="170" ry="26" fill={fill('ground')} />
        <ellipse cx="482" cy="300" rx="112" ry="22" fill={fill('ground')} />

        <g data-piece="knight" transform="translate(46 15) rotate(-12 123 145)">
          <path
            fill={fill('stone')}
            fillRule="evenodd"
            d="M29 263l15-26 29-16C53 171 68 128 106 87L94 27l37 37 26-32 9 31c22 12 31 27 42 50l36 37-9 25-29 8-32-23-24 3c-19 13-25 30-16 45 11 15 36 22 62 30l16 25 3 16H25zm59-42c-11-38 4-76 40-108-19 33-26 60-16 92 3 9 8 17 15 23z"
          />
          <path
            fill={fill('warm')}
            d="M94 27l37 37 26-32 9 31-25 15-35 9zM106 87l35-9-13 35c-36 32-51 70-40 108l-15 0C53 171 68 128 106 87z"
          />
          <path
            fill={fill('cool')}
            d="m141 78 25-15c22 12 31 27 42 50l36 37-54-19-29-43zM150 163c-19 13-25 30-16 45 11 15 36 22 62 30l-69-10c-22-24-25-64-11-84l12-31 11 34z"
          />
          <path fill={fill('warm')} d="m161 88 29 43 54 19-9 25-29 8-32-23-24 3 8-20 18-16z" />
          <path fill={fill('bevel')} d="m44 237 29-16 54 7 69 10 16 25 3 16H25l4-16z" />
          <path
            d="M29 263h183M44 237l152 1M94 27l37 37 26-32M106 87c-37 40-53 83-33 134"
            style={edge('--art-facet-hi', 0.55)}
          />
          <path
            d="M166 63c22 12 31 27 42 50l36 37M88 221c-11-38 4-76 40-108"
            style={edge('--art-rim', 0.75)}
          />
          {/* Eye and nostril, cut through to the canvas. */}
          <path
            d="m175 118 13 5-11 5zM222 154l10 2-7 5z"
            style={{ fill: 'var(--bg)', opacity: 0.85 }}
          />
        </g>

        <g data-piece="pawn" transform="translate(412 91) rotate(14 75 104)">
          <path
            fill={fill('stone')}
            d="M74 12c26 0 44 19 44 43 0 17-9 31-24 39l7 13h11v12H98c3 26 15 45 37 59l9 4v12l9 7v14H-3v-14l9-7v-12l9-4c22-14 34-33 37-59H38v-12h11l7-13C40 87 31 72 31 55c0-24 18-43 43-43z"
          />
          <path
            fill={fill('warm')}
            d="M74 12c-20 8-29 21-27 43 2 19 14 29 32 32L56 94C40 87 31 72 31 55c0-24 18-43 43-43zM58 119h17c-2 27-9 45-24 59H15c22-14 34-33 37-59z"
          />
          <path
            fill={fill('cool')}
            d="M74 12c26 0 44 19 44 43 0 17-9 31-24 39H56l23-7c25-6 33-22 30-39-2-17-15-29-35-36zM75 119h23c3 26 15 45 37 59H92c-13-15-18-36-17-59z"
          />
          <path
            fill={fill('bevel')}
            d="m56 94-7 13H38v12h74v-12h-11l-7-13zM15 178h120l9 4v12l9 7v14H-3v-14l9-7v-12z"
          />
          <path
            d="M31 55c0-24 18-43 43-43M38 107h74M15 178h120M6 194h138"
            style={edge('--art-facet-hi', 0.6)}
          />
          <path d="M118 55c0 17-9 31-24 39m4 25c3 26 15 45 37 59" style={edge('--art-rim', 0.78)} />
        </g>
      </svg>
    </div>
  );
}
