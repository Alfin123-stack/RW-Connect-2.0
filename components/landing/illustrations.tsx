/**
 * Ilustrasi orisinal RWConnect (SVG) — gaya tampak depan seperti sketsa denah kampung:
 * garis tinta 1.4px, bidang kertas, dan SATU pita berpola batik kawung sebagai ciri khas.
 * Semua warna memakai CSS variable sehingga ikut tema terang/gelap.
 */

const sv = (o: Record<string, string | number>) => o as unknown as React.CSSProperties;

/** Pola batik kawung: lingkaran saling tumpang (didefinisikan per-SVG agar id unik). */
function Kawung({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="currentColor" strokeWidth="0.9">
          <circle cx="0" cy="0" r="8" />
          <circle cx="16" cy="0" r="8" />
          <circle cx="0" cy="16" r="8" />
          <circle cx="16" cy="16" r="8" />
          <circle cx="8" cy="8" r="8" />
        </g>
      </pattern>
    </defs>
  );
}

function Star({
  x, y, r = 7, twinkle = true,
}: { x: number; y: number; r?: number; twinkle?: boolean }) {
  return (
    <g className={`s ${twinkle ? "twinkle" : ""}`}>
      <path d={`M${x - r} ${y}h${2 * r}M${x} ${y - r}v${2 * r}`} />
      <path d={`M${x - r * 0.45} ${y - r * 0.45}l${r * 0.9} ${r * 0.9}M${x - r * 0.45} ${y + r * 0.45}l${r * 0.9} ${-r * 0.9}`} opacity={0.5} />
    </g>
  );
}

interface ArtProps {
  className?: string;
  /** true → bagian-bagian menyatu (kartu aktif); false → terurai sedikit */
  active?: boolean;
}

/** "Terinformasi" — papan pengumuman beratap genteng; kertas-kertas terbang masuk saat aktif. */
export function BoardArt({ className, active = true }: ArtProps) {
  return (
    <svg
      viewBox="0 0 300 230"
      className={`art ${className ?? ""}`}
      style={sv({ "--k": active ? 0 : 1 })}
      fill="none"
      role="img"
      aria-label="Papan pengumuman warga beratap genteng">
      <Kawung id="kw-board" />
      {/* tiang & tanah */}
      <path className="s" d="M80 56v160M220 56v160M52 216h196" />
      {/* atap genteng */}
      <g className="part" style={sv({ "--oy": "-26px", "--pd": "0.05s" })}>
        <path className="s f1" d="M62 52 150 14l88 38z" />
        <path className="s" d="M84 42h132M106 33h88M128 24h44" />
      </g>
      {/* pita kawung */}
      <g className="part" style={sv({ "--oy": "-14px", "--pd": "0.12s" })}>
        <rect className="s paper" x="86" y="56" width="128" height="24" />
        <rect className="pat" x="86" y="56" width="128" height="24" fill="url(#kw-board)" />
      </g>
      {/* kertas pengumuman */}
      <g className="part" style={sv({ "--ox": "-18px", "--oy": "-22px", "--or": "-8deg", "--pd": "0.2s" })}>
        <rect className="s paper" x="94" y="92" width="48" height="52" transform="rotate(-3 118 118)" />
        <path className="s" d="M104 108h28M104 118h22M104 128h26" />
        <circle className="ac s" cx="118" cy="97" r="2.4" />
      </g>
      <g className="part" style={sv({ "--ox": "20px", "--oy": "-30px", "--or": "7deg", "--pd": "0.27s" })}>
        <rect className="s paper" x="154" y="90" width="52" height="40" transform="rotate(2 180 110)" />
        <path className="s" d="M164 104h32M164 114h24" />
        <circle className="ac s" cx="180" cy="95" r="2.4" />
      </g>
      <g className="part" style={sv({ "--oy": "-20px", "--or": "-3deg", "--pd": "0.34s" })}>
        <rect className="s paper" x="100" y="154" width="100" height="46" transform="rotate(-1 150 176)" />
        <path className="s" d="M112 168h76M112 180h56M112 190h66" />
      </g>
      <Star x={256} y={52} r={8} />
      <Star x={46} y={84} r={5} />
    </svg>
  );
}

/** "Didengar" — kotak aspirasi di tiang; amplop meluncur ke celahnya saat aktif. */
export function MailboxArt({ className, active = true }: ArtProps) {
  return (
    <svg
      viewBox="0 0 300 230"
      className={`art ${className ?? ""}`}
      style={sv({ "--k": active ? 0 : 1, "--a": active ? 1 : 0 })}
      fill="none"
      role="img"
      aria-label="Kotak aspirasi dengan amplop">
      <Kawung id="kw-mail" />
      <path className="s" d="M150 124v92M118 216h64" />
      <g className="part" style={sv({ "--oy": "-12px", "--pd": "0.05s" })}>
        <rect className="s paper" x="92" y="64" width="116" height="62" rx="4" />
        <path className="s f3" d="M92 64l22-22h72l22 22z" />
        <rect className="pat" x="92" y="64" width="116" height="14" fill="url(#kw-mail)" />
        <path className="s" d="M118 94h64" strokeWidth="3.4" />
        <path className="s" d="M208 84h22V54M230 54l20 9-20 9z" />
        <rect className="s ac" x="110" y="104" width="30" height="12" rx="2" />
      </g>
      <path className="s dash" d="M214 50C192 62 180 72 168 84" />
      <g className="post" style={sv({ "--ox": "-54px", "--oy": "62px" })}>
        <g className="s" transform="translate(232 36) rotate(14)">
          <rect className="paper" x="-21" y="-13" width="42" height="26" rx="2" />
          <path d="M-21 -13l21 14 21-14" />
        </g>
      </g>
      <Star x={260} y={104} r={7} />
      <Star x={48} y={62} r={5} />
    </svg>
  );
}

/** "Terhubung" — umbul-umbul dan lampion di depan balai warga; bendera jatuh satu per satu. */
export function FestivalArt({ className, active = true }: ArtProps) {
  const flags = [66, 96, 126, 156, 186, 216, 244];
  const sag = (x: number) => 58 + 40 * (1 - Math.pow((x - 150) / 120, 2));
  const fill = ["f1", "f2", "f3"];
  return (
    <svg
      viewBox="0 0 300 230"
      className={`art ${className ?? ""}`}
      style={sv({ "--k": active ? 0 : 1 })}
      fill="none"
      role="img"
      aria-label="Umbul-umbul dan lampion di depan balai warga">
      <Kawung id="kw-fest" />
      <path className="s" d="M30 46v170M270 46v170M12 216h276" />
      <path className="s" d="M30 52Q150 126 270 52" />
      {flags.map((fx, i) => {
        const y = sag(fx);
        return (
          <g
            key={fx}
            className="part"
            style={sv({ "--oy": "-26px", "--or": i % 2 ? "12deg" : "-12deg", "--pd": `${0.05 + i * 0.07}s` })}>
            <path className={`s ${fill[i % 3]}`} d={`M${fx - 11} ${y - 1}h22l-11 24z`} />
          </g>
        );
      })}
      <g className="part" style={sv({ "--oy": "-12px", "--pd": "0.1s" })}>
        <path className="s" d="M150 96v12" />
        <ellipse className="s f3" cx="150" cy="122" rx="11" ry="14" />
        <path className="s" d="M144 122h12M150 108v28" opacity="0.5" />
      </g>
      {/* balai */}
      <g className="part" style={sv({ "--oy": "-8px", "--pd": "0.16s" })}>
        <path className="s f1" d="M82 176 150 142l68 34z" />
        <rect className="pat" x="96" y="176" width="108" height="8" fill="url(#kw-fest)" />
        <path className="s" d="M96 184v32M204 184v32M96 184h108" />
        <rect className="s paper" x="132" y="190" width="36" height="26" />
      </g>
      <Star x={256} y={30} r={7} />
      <Star x={152} y={26} r={5} />
    </svg>
  );
}

/** Pemandangan kampung (pengganti foto testimoni) — ganti dengan foto asli bila ada. */
export function KampungScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 480"
      className={`kampung ${className ?? ""}`}
      role="img"
      aria-label="Ilustrasi jalan kampung saat fajar"
      preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="kp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--t-pandan)" }} />
          <stop offset="0.55" style={{ stopColor: "var(--t-kunyit)" }} />
          <stop offset="1" style={{ stopColor: "var(--t-genteng)" }} />
        </linearGradient>
        <Kawung id="kw-kp" />
      </defs>
      <rect width="420" height="480" fill="url(#kp-sky)" />
      <circle cx="300" cy="210" r="58" style={{ fill: "var(--accent)", opacity: 0.28 }} />
      <circle cx="300" cy="210" r="34" style={{ fill: "var(--accent)", opacity: 0.4 }} />
      {/* bukit */}
      <path d="M0 290c60-40 120-46 190-20s140 22 230-18v230H0z" style={{ fill: "var(--t-pandan)", opacity: 0.85 }} />
      {/* rumah */}
      <g className="s" style={{ color: "var(--ink)" }}>
        <path className="paper" d="M20 340v-70h96v70z" />
        <path className="f1" d="M10 272l58-40 58 40z" />
        <path className="paper" d="M132 340v-90h78v90z" />
        <path className="f1" d="M122 252l49-36 49 36z" />
        <rect className="f3" x="150" y="278" width="22" height="24" />
        <rect className="f3" x="40" y="292" width="20" height="20" />
        <path className="paper" d="M300 340v-78h100v78z" />
        <path className="f1" d="M290 264l60-40 60 40z" />
        <rect className="f3" x="330" y="288" width="22" height="52" />
      </g>
      {/* pos kamling + kentongan */}
      <g className="s" style={{ color: "var(--ink)" }}>
        <path className="paper" d="M226 340v-56h58v56z" />
        <path className="f2" d="M218 286l37-26 37 26z" />
        <rect className="pat" x="226" y="320" width="58" height="8" fill="url(#kw-kp)" />
        <circle className="f3" cx="255" cy="306" r="7" />
      </g>
      {/* jalan */}
      <path d="M0 340h420v140H0z" style={{ fill: "var(--slate-300)", opacity: 0.9 }} />
      <path d="M170 340h80l120 140H50z" style={{ fill: "var(--slate-200)" }} />
      <g className="s" style={{ color: "var(--ink)", opacity: 0.55 }}>
        <path d="M210 356v14M210 392v20M210 436v30" />
      </g>
      {/* lampu jalan */}
      <g className="s" style={{ color: "var(--ink)" }}>
        <path d="M60 456V300M60 300q0-14 18-14" />
        <circle cx="80" cy="286" r="6" className="f3" />
      </g>
      <circle cx="80" cy="286" r="26" style={{ fill: "var(--t-kunyit)", opacity: 0.45 }} />
      {/* coretan tangan */}
      <path className="s" d="M300 430c20-34 60-44 80-24" style={{ color: "var(--accent)" }} />
      <g style={{ color: "var(--ink)" }}>
        <Star x={350} y={90} r={7} />
        <Star x={90} y={110} r={5} />
      </g>
    </svg>
  );
}

/**
 * Gapura RW: tiang berundak, pita kawung, dua daun gerbang yang membuka mengikuti
 * CSS variable --open (0 → 1) dan memperlihatkan matahari terbit di jalan kampung.
 */
export function GapuraArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 340"
      className={`gapura-svg ${className ?? ""}`}
      fill="none"
      role="img"
      aria-label="Gapura RW yang terbuka ke jalan kampung">
      <Kawung id="kw-gate" />
      {/* di balik gerbang: matahari & jalan (muncul seiring --open) */}
      <g className="gap-reveal">
        <circle cx="210" cy="206" r="62" style={{ fill: "var(--t-kunyit)" }} />
        <g className="s" style={{ stroke: "var(--accent)" }}>
          <path d="M210 112v-16M146 206h-18M274 206h18M164 160l-12-12M256 160l12-12" />
        </g>
        <path d="M172 340l22-132h32l22 132z" style={{ fill: "var(--t-genteng)" }} />
        <g className="s">
          <path d="M184 214v-38M236 214v-38" />
          <circle className="f3" cx="184" cy="170" r="6" />
          <circle className="f3" cx="236" cy="170" r="6" />
        </g>
      </g>
      {/* tiang & atap */}
      <g className="s">
        <path className="paper" d="M62 330V122h40v208M318 330V122h40v208" />
        <path className="paper" d="M54 122h56v-14H62V94h40V82h8M310 122h56v-14h-48V94h40V82h-8" />
        <path className="paper" d="M62 82h296V60H62z" />
        <path d="M96 330h228M54 338h312" />
      </g>
      <rect className="pat" x="62" y="60" width="296" height="22" fill="url(#kw-gate)" />
      <text x="210" y="44" textAnchor="middle" className="gate-text">RW 07</text>
      {/* daun gerbang */}
      <g className="s">
        <g className="leaf leaf-l">
          <path className="paper" d="M102 124L170 138V318L102 330z" />
          <path d="M116 168v110M132 150v156M148 144v168" opacity="0.4" />
        </g>
        <g className="leaf leaf-r">
          <path className="paper" d="M318 124L250 138V318L318 330z" />
          <path d="M304 168v110M288 150v156M272 144v168" opacity="0.4" />
        </g>
      </g>
      <Star x={30} y={70} r={6} />
      <Star x={392} y={96} r={5} />
    </svg>
  );
}
