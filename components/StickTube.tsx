// Bamboo holder of 问路签, drawn in the light of the painting. Each stick leans
// from the point where it crosses the mouth; `picked` works its way out while
// the holder is shaken (styles/ask.css).
const picked = 5;
const sticks = [
  [-13, 58],
  [-10, 32],
  [-8.5, 66],
  [-5, 20],
  [-3, 50],
  [0.5, 28],
  [2.5, 60],
  [5, 16],
  [8, 48],
  [10.5, 30],
  [13.5, 62],
].map(([turn, top], i) => ({ turn, top, x: 71 + i * 9 }));

export default function StickTube() {
  return (
    <svg className="tube" viewBox="0 0 240 350" aria-hidden="true">
      <defs>
        <linearGradient id="tube-wall">
          <stop stopColor="#6f4f2c" />
          <stop offset=".14" stopColor="#a97f49" />
          <stop offset=".38" stopColor="#e3c38a" />
          <stop offset=".62" stopColor="#c9a162" />
          <stop offset=".86" stopColor="#8f6839" />
          <stop offset="1" stopColor="#5f4224" />
        </linearGradient>
        <linearGradient id="tube-mouth" x2="0" y2="1">
          <stop stopColor="#2c1d10" />
          <stop offset="1" stopColor="#5a4026" />
        </linearGradient>
        <linearGradient id="tube-stick">
          <stop stopColor="#c8a467" />
          <stop offset=".35" stopColor="#f3e0b4" />
          <stop offset="1" stopColor="#cfab70" />
        </linearGradient>
        <radialGradient id="tube-shade">
          <stop offset=".45" stopColor="#14263a" stopOpacity=".24" />
          <stop offset="1" stopColor="#14263a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="330" rx="98" ry="18" fill="url(#tube-shade)" />
      <g className="tube-body">
        <ellipse cx="120" cy="158" rx="62" ry="15" fill="url(#tube-mouth)" />
        {sticks.map(({ turn, top, x }, i) => (
          <g key={x} transform={`rotate(${turn} ${x + 4} 160)`}>
            <g
              className={i === picked ? "tube-stick picked" : "tube-stick"}
              style={{ "--i": i } as React.CSSProperties}
            >
              <rect
                x={x}
                y={top}
                width="8.6"
                height="200"
                rx="2.6"
                fill="url(#tube-stick)"
              />
              <path
                d={`M${x} ${top + 17}v-14.4q0-2.6 2.6-2.6h3.4q2.6 0 2.6 2.6v14.4z`}
                fill="#b9382a"
              />
            </g>
          </g>
        ))}
        <path
          d="M58 158q62 28 124 0l-5 160q-57 20-114 0z"
          fill="url(#tube-wall)"
        />
        <path
          d="M58 158q62 28 124 0l-.2 7q-61.8 28-123.6 0z"
          fill="#f4deae"
          opacity=".62"
        />
        <g fill="none" strokeWidth="2">
          <path
            d="M60 212q60 25 120 0M62 296q58 22 116 0"
            stroke="#5b3f22"
            opacity=".5"
          />
          <path
            d="M60 215q60 25 120 0M62 299q58 22 116 0"
            stroke="#fbe9c2"
            opacity=".42"
          />
        </g>
        <path d="M97 190q23 4 46 0v92q-23 5-46 0z" fill="#b9382a" />
        <path
          d="M101 195q19 3 38 0v83q-19 4-38 0z"
          fill="none"
          stroke="#f3d9a4"
          strokeWidth="1.2"
          opacity=".75"
        />
        <g fill="#fbe7bd" textAnchor="middle">
          <text x="120" y="230">
            问
          </text>
          <text x="120" y="265">
            路
          </text>
        </g>
      </g>
    </svg>
  );
}
