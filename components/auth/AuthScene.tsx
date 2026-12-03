/**
 * Adegan kampung untuk halaman masuk/daftar. Warna langit, posisi matahari/bulan, dan bintang
 * dikendalikan CSS variable dari `.scene` (data-daypart + tema), jadi satu gambar melayani
 * pagi, siang, sore, malam — terang maupun gelap.
 */
const STARS: [number, number, number][] = [
  [120, 70, 1.6], [260, 140, 1.2], [420, 60, 1.8], [560, 170, 1.2], [700, 90, 1.5], [860, 50, 1.2],
  [980, 150, 1.8], [1120, 80, 1.3], [1260, 160, 1.6], [1400, 60, 1.2], [1520, 130, 1.8], [200, 230, 1.2],
  [820, 220, 1.4], [1340, 250, 1.2],
];

function House({ x, y, w, h, roof, tone }: { x: number; y: number; w: number; h: number; roof: number; tone: "f1" | "f2" | "f3" }) {
  return (
    <g>
      <rect className="s paper" x={x} y={y - h} width={w} height={h} />
      <path className={`s ${tone}`} d={`M${x - 10} ${y - h}L${x + w / 2} ${y - h - roof}L${x + w + 10} ${y - h}z`} />
      <rect className="s f3" x={x + w * 0.18} y={y - h * 0.62} width={w * 0.22} height={h * 0.28} />
      <rect className="s f3" x={x + w * 0.62} y={y - h * 0.62} width={w * 0.2} height={h * 0.28} />
    </g>
  );
}

export function AuthScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      className={`kampung ${className ?? ""}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden>
      <defs>
        <linearGradient id="as-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--sky-1)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--sky-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--sky-3)" }} />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#as-sky)" />
      <g style={{ fill: "#f4efe4", opacity: "var(--star-o)" }}>
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <circle style={{ cx: "var(--sun-x)", cy: "var(--sun-y)", fill: "var(--sun-c)", opacity: 0.22 }} r="120" />
      <circle style={{ cx: "var(--sun-x)", cy: "var(--sun-y)", fill: "var(--sun-c)", opacity: 0.4 }} r="70" />
      <circle style={{ cx: "var(--sun-x)", cy: "var(--sun-y)", fill: "var(--sun-c)", opacity: 0.9 }} r="40" />

      {/* bukit */}
      <path d="M0 640c160-70 300-96 470-70s300 50 470 0 330-80 660-10v340H0z" style={{ fill: "color-mix(in srgb, var(--t-pandan) 82%, var(--sky-3))", opacity: 0.95 }} />
      <path d="M0 700c220-50 380-40 600 0s420 30 640-10 260-20 360 0v220H0z" style={{ fill: "color-mix(in srgb, var(--t-pandan) 60%, var(--slate-300))" }} />

      {/* deretan rumah */}
      <g style={{ color: "var(--ink)" }}>
        <House x={560} y={720} w={96} h={70} roof={46} tone="f1" />
        <House x={700} y={724} w={120} h={92} roof={56} tone="f2" />
        <House x={880} y={720} w={88} h={64} roof={42} tone="f1" />
        <House x={1020} y={724} w={130} h={100} roof={60} tone="f1" />
        <House x={1220} y={720} w={96} h={72} roof={44} tone="f2" />
        <House x={1370} y={724} w={110} h={86} roof={52} tone="f1" />
        <House x={430} y={724} w={86} h={62} roof={40} tone="f2" />
      </g>

      {/* jalan */}
      <path d="M0 724h1600v176H0z" style={{ fill: "var(--slate-300)" }} />
      <path d="M560 724h480l420 176H120z" style={{ fill: "var(--slate-200)" }} />
      <g className="s" style={{ color: "var(--ink)", opacity: 0.5 }}>
        <path d="M800 744v24M800 796v32M800 862v38" />
      </g>

      {/* lampu jalan */}
      <g className="s" style={{ color: "var(--ink)" }}>
        <path d="M1480 880V560M1480 560q0-26 34-26" />
        <circle className="f3" cx="1514" cy="534" r="10" />
        <path d="M770 880V610M770 610q0-22 30-22" />
        <circle className="f3" cx="800" cy="588" r="9" />
      </g>
    </svg>
  );
}
