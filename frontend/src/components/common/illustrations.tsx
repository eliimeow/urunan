import type { CSSProperties, ReactNode, SVGProps } from "react";
import { Starburst } from "@/components/common/Decor";
import { cn } from "@/lib/utils";

const HEART =
  "M0 52C-20 34-62 8-62-20C-62-42-46-54-30-54C-15-54-5-46 0-36C5-46 15-54 30-54C46-54 62-42 62-20C62 8 20 34 0 52Z";

/** Ilustrasi bergaris tepi hitam. Dekoratif, jadi tidak dibacakan pembaca layar. */
function Art({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="var(--border)"
      strokeWidth={4}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn("pointer-events-none block overflow-visible", className)}
      {...props}
    />
  );
}

function GraduationCap({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <path d="M-29 4V25C-15 36 15 36 29 25V4Z" fill="var(--foreground)" />
      <path d="M0-23L58 0L0 23L-58 0Z" fill="var(--accent)" />
      <path d="M0 0L44 8V33" />
      <circle cx="44" cy="37" r="6" fill="var(--warning)" />
    </g>
  );
}

function Coin({ cx, cy, r = 22 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="var(--warning)" />
      <text
        x={cx}
        y={cy}
        dy="0.35em"
        textAnchor="middle"
        fontSize={r * 0.85}
        fontWeight={800}
        fill="var(--foreground)"
        stroke="none"
      >
        Rp
      </text>
    </g>
  );
}

/** Lengan: garis tebal hitam ditimpa garis berwarna, dengan tangan di ujungnya. */
function Arm({ d, hand, shirt, skin }: { d: string; hand: [number, number]; shirt: string; skin: string }) {
  return (
    <g>
      <circle cx={hand[0]} cy={hand[1]} r={9} fill={skin} />
      <path d={d} strokeWidth={22} strokeLinecap="butt" />
      <path d={d} stroke={shirt} strokeWidth={14} strokeLinecap="butt" />
    </g>
  );
}

interface FriendProps {
  x: number;
  y: number;
  shirt: string;
  skin: string;
  /** Rambut atau kerudung di belakang wajah. */
  back?: ReactNode;
  /** Rambut di depan wajah. */
  front?: ReactNode;
}

/** Satu orang setengah badan; (x, y) adalah pusat wajah. */
function Friend({ x, y, shirt, skin, back, front }: FriendProps) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-36 110V62C-36 40-22 28 0 28S36 40 36 62V110" fill={shirt} />
      {back}
      <circle r="23" fill={skin} />
      {front}
      <g fill="var(--foreground)" stroke="none">
        <circle cx="-8" cy="1" r="2.6" />
        <circle cx="8" cy="1" r="2.6" />
      </g>
      <path d="M-7 9C-3 14 3 14 7 9" strokeWidth={3} />
    </g>
  );
}

/** Teman-teman bergotong royong mengangkat hati bertoga; berdiri di tepi atas elemen di bawahnya. */
export function FriendsLifting({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("group/friends relative", className)}>
      <Starburst className="absolute top-[-9%] left-[21%] w-[58%] decor-spin text-highlight" />
      {/* Hati di lapisan sendiri supaya gerakannya tidak menggambar ulang seluruh ilustrasi */}
      <div className="absolute inset-0 decor-float">
        <Art
          viewBox="0 0 440 260"
          className="w-full transition-transform duration-500 group-hover/friends:-translate-y-1.5 motion-reduce:transition-none"
        >
          <path d={HEART} transform="translate(220 98)" fill="var(--danger)" />
          <path d="M176 82C176 68 184 61 194 61" stroke="var(--secondary-background)" strokeWidth={6} />
          <GraduationCap transform="translate(222 34) rotate(-7)" />
        </Art>
      </div>
      {/* Kaki ilustrasi dipotong tepat di tepi bawah */}
      <Art viewBox="0 0 440 260" className="relative w-full [clip-path:inset(-50%_-50%_0)]">
        <Friend
          x={70}
          y={196}
          shirt="var(--warning)"
          skin="#f2b98a"
          front={<path d="M-23 0C-27-18-14-29 2-28C18-28 27-16 23 0C18-8 10-12 2-10C-8-8-16-9-23 0Z" fill="var(--foreground)" />}
        />
        <Arm d="M46 248C14 232 12 196 27 166" hand={[30, 158]} shirt="var(--warning)" skin="#f2b98a" />
        <Coin cx={34} cy={132} r={20} />

        <Friend
          x={370}
          y={196}
          shirt="var(--highlight)"
          skin="#e3a06f"
          back={<path d="M-28 34V-4C-28-22-16-31 0-31S28-22 28-4V34Z" fill="#5b3420" />}
          front={<path d="M-23 0C-22-18-12-25 2-24C16-23 23-14 23 0C12-2 3-8-2-15C-6-7-13-2-23 0Z" fill="#5b3420" />}
        />
        <Arm d="M394 248C426 232 428 196 413 166" hand={[410, 158]} shirt="var(--highlight)" skin="#e3a06f" />
        <g transform="translate(406 130) rotate(10)">
          <rect x="-19" y="-24" width="38" height="46" rx="4" fill="var(--info)" />
          <path d="M-10-24V22M0-10H10" />
        </g>

        <Friend
          x={160}
          y={180}
          shirt="var(--secondary-background)"
          skin="#d9925f"
          back={<path d="M-34 46C-32 22-31 12-30-2C-29-20-17-31 0-31S29-20 30-2C31 12 32 22 34 46C16 58-16 58-34 46Z" fill="var(--accent)" />}
        />
        <Arm d="M134 226C100 198 112 146 162 120" hand={[168, 117]} shirt="var(--secondary-background)" skin="#d9925f" />
        <Arm d="M188 230C204 208 206 184 202 154" hand={[201, 146]} shirt="var(--secondary-background)" skin="#d9925f" />

        <Friend
          x={280}
          y={180}
          shirt="var(--info)"
          skin="#8d5a3a"
          front={
            <path
              d="M-23 0C-32-4-32-16-23-19C-23-30-9-35-2-29C7-37 21-31 21-21C32-18 32-4 23 0C18-8 10-12 0-12S-18-8-23 0Z"
              fill="var(--foreground)"
            />
          }
        />
        <Arm d="M306 226C340 198 328 146 278 120" hand={[272, 117]} shirt="var(--info)" skin="#8d5a3a" />
        <Arm d="M252 230C236 208 234 184 238 154" hand={[239, 146]} shirt="var(--info)" skin="#8d5a3a" />
      </Art>
    </div>
  );
}

/** Balon notifikasi berekor ke kanan bawah; pusatnya di titik nol. */
const NOTICE = "M-36-30H36C42-30 46-26 46-20V18C46 24 42 28 36 28H22L30 46L2 28H-36C-42 28-46 24-46 18V-20C-46-26-42-30-36-30Z";

/** Mahasiswa belajar di depan laptop sambil menerima notifikasi donasi dan dukungan. Berdiri di tepi bawah pembungkusnya. */
export function StudyDesk({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 440 290" strokeWidth={5} className={cn("w-full", className)}>
      <path d="M128 290V250C128 216 162 202 220 202S312 216 312 250V290Z" fill="var(--warning)" />
      <g className="origin-[220px_200px] desk-nod">
        <circle cx="220" cy="142" r="47" fill="#d9925f" />
        <path d="M173 142C164 102 188 82 220 84C254 80 278 104 267 142C260 122 242 114 222 119C204 112 184 121 173 142Z" fill="var(--foreground)" />
        <path d="M169 140C164 66 276 66 271 140" strokeWidth={17} />
        <path d="M169 140C164 66 276 66 271 140" stroke="var(--accent)" strokeWidth={8} />
        <rect x="156" y="126" width="22" height="40" rx="10" fill="var(--highlight)" />
        <rect x="262" y="126" width="22" height="40" rx="10" fill="var(--highlight)" />
        <path d="M196 148C199 140 209 140 212 148M228 148C231 140 241 140 244 148" />
        <path d="M207 161C211 172 229 172 233 161Z" fill="var(--secondary-background)" strokeWidth={4} />
      </g>

      <rect x="136" y="196" width="168" height="90" rx="10" fill="var(--secondary-background)" />
      <path d={HEART} transform="translate(220 240) scale(0.4)" strokeWidth={12} fill="var(--danger)" />
      <rect x="112" y="278" width="216" height="12" rx="5" fill="var(--info)" />

      <rect x="10" y="264" width="94" height="26" rx="4" fill="var(--info)" />
      <rect x="20" y="238" width="80" height="26" rx="4" fill="var(--danger)" />
      <rect x="12" y="214" width="88" height="24" rx="4" fill="var(--secondary-background)" />
      <GraduationCap transform="translate(56 190) rotate(-5) scale(0.85)" />

      <path d="M404 250H412C426 250 426 276 412 276H404" strokeWidth={8} />
      <path d="M352 238H406V278C406 286 402 290 394 290H364C356 290 352 286 352 278Z" fill="var(--highlight)" />
      <path className="desk-steam" d="M368 224C360 214 376 208 368 198M390 224C382 214 398 208 390 198" />

      <g transform="translate(96 78)">
        <g className="desk-notice">
          <path d={NOTICE} fill="var(--secondary-background)" />
          <Coin cx={0} cy={-1} r={21} />
        </g>
      </g>
      <g transform="translate(346 92)">
        <g className="desk-notice [animation-delay:-3s]">
          <path d={NOTICE} transform="scale(-1 1)" fill="var(--accent)" />
          <path d={HEART} transform="scale(0.36)" strokeWidth={13} fill="var(--danger)" />
        </g>
      </g>
    </Art>
  );
}

const JAR_COINS: [number, number][] = [
  [78, 272],
  [114, 273],
  [150, 272],
  [186, 273],
  [222, 272],
  [96, 241],
  [133, 243],
  [169, 241],
  [205, 243],
  [116, 211],
  [188, 212],
];

/** Toples urunan bertoga: koin-koin kecil yang terkumpul untuk kuliah. */
export function DonationJar({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("relative", className)}>
      <Starburst className="absolute top-[4%] left-[-12%] w-[124%] decor-spin text-warning" />
      <Art viewBox="0 0 300 310" className="relative w-full">
        {/* Bayangan keras */}
        <path d="M78 104H238V122C252 128 258 140 258 156V272C258 294 244 308 222 308H94C72 308 58 294 58 272Z" fill="var(--foreground)" />
        <rect x="50" y="112" width="200" height="188" rx="36" fill="var(--secondary-background)" />
        {JAR_COINS.map(([cx, cy]) => (
          <Coin key={`${cx}-${cy}`} cx={cx} cy={cy} />
        ))}
        <rect x="68" y="90" width="164" height="28" rx="8" fill="var(--main)" />
        <path d="M74 150V190" stroke="var(--main)" strokeWidth={8} />
        <path d={HEART} transform="translate(152 208) scale(0.72)" fill="var(--danger)" strokeWidth={5.5} />
        <GraduationCap transform="translate(150 58) rotate(-6) scale(1.35)" />
      </Art>
      <Art viewBox="0 0 60 60" className="absolute top-[18%] right-[-10%] w-[20%] decor-float">
        <Coin cx={30} cy={30} r={26} />
      </Art>
    </div>
  );
}

/** Hati yang berhamburan dari lubang celengan; `to` adalah tempat berhentinya. */
const PIGGY_HEARTS = [
  { to: "translate(-134px, -62px) rotate(-18deg)", size: 0.42, fill: "var(--danger)" },
  { to: "translate(-66px, -124px) rotate(-8deg)", size: 0.3, fill: "var(--highlight)" },
  { to: "translate(140px, -78px) rotate(16deg)", size: 0.38, fill: "var(--danger)" },
  { to: "translate(176px, -14px) rotate(24deg)", size: 0.26, fill: "var(--warning)" },
];

/** Lapisan gapura dari luar ke dalam; denyutnya merambat dari dalam ke luar. */
const PIGGY_ARCHES = [
  { inset: 0, fill: "var(--warning)", delay: "180ms" },
  { inset: 30, fill: "var(--accent)", delay: "90ms" },
  { inset: 60, fill: "var(--secondary-background)", delay: "0ms" },
];

/** Telinga dan tangan digambar sekali di kiri, lalu dicerminkan. */
const PIGGY_SIDES = [undefined, "translate(400 0) scale(-1 1)"];

/**
 * Celengan yang diberi koin: menunggu penasaran, meregang menyambut koin, lalu melompat dan bersorak.
 * Berdiri di tepi bawah pembungkusnya. `scene` menambahkan gapura dan tangan pemberi koin, untuk ukuran besar.
 */
export function PiggyBank({ scene = false, className }: { scene?: boolean; className?: string }) {
  return (
    <Art viewBox="0 0 400 400" className={className}>
      {scene &&
        PIGGY_ARCHES.map(({ inset, fill, delay }) => (
          <path
            key={inset}
            d={`M${inset} 400V200A${200 - inset} ${200 - inset} 0 0 1 ${400 - inset} 200V400Z`}
            fill={fill}
            className="origin-[200px_400px] piggy-arch"
            style={{ animationDelay: delay }}
          />
        ))}

      <g className="origin-[200px_400px] piggy-hop">
        {PIGGY_SIDES.map((side) => (
          <g key={side ?? "left"} transform={side}>
            <g className="origin-[116px_212px] piggy-ear">
              <path d="M84 236C58 200 56 164 66 146C98 144 134 162 152 188Z" fill="var(--main)" />
              <path d="M92 208C80 190 78 176 81 165C98 166 114 174 125 186Z" fill="var(--highlight)" strokeWidth={3} />
            </g>
            <path className="origin-[100px_300px] piggy-arm" d="M88 312C64 296 42 272 36 254C32 236 50 226 64 236C82 250 98 268 110 288Z" fill="var(--main)" />
            <path d="M124 350V388C124 395 128 398 134 398H164C170 398 174 395 174 388V350Z" fill="var(--main)" />
          </g>
        ))}
        <ellipse cx="208" cy="290" rx="136" ry="100" fill="var(--foreground)" />
        <ellipse cx="200" cy="282" rx="136" ry="100" fill="var(--main)" />
        <path d="M296 230C308 244 315 258 318 274" stroke="var(--secondary-background)" strokeWidth={9} />
        <rect x="164" y="192" width="72" height="13" rx="6.5" fill="var(--foreground)" />

        <g fill="var(--danger)" stroke="none">
          <ellipse cx="106" cy="302" rx="18" ry="11" />
          <ellipse cx="294" cy="302" rx="18" ry="11" />
        </g>
        <ellipse cx="200" cy="288" rx="44" ry="29" fill="var(--highlight)" />
        <path d="M186 282V294M214 282V294" strokeWidth={9} />

        {/* Menunggu: mata melirik ke koin, mulut melongo */}
        <g className="piggy-wait opacity-0">
          <g className="origin-[200px_254px] piggy-blink">
            <g fill="var(--secondary-background)">
              <circle cx="138" cy="254" r="21" />
              <circle cx="262" cy="254" r="21" />
            </g>
            <g fill="var(--foreground)" stroke="none">
              <circle cx="143" cy="245" r="11" />
              <circle cx="257" cy="245" r="11" />
            </g>
            <g fill="var(--secondary-background)" stroke="none">
              <circle cx="147" cy="241" r="3.5" />
              <circle cx="261" cy="241" r="3.5" />
            </g>
          </g>
          <ellipse cx="200" cy="342" rx="13" ry="14" fill="var(--foreground)" />
        </g>
        {/* Senang: keadaan ini juga yang tampil bila gerakan dikurangi */}
        <g className="piggy-happy">
          <path d="M116 262C122 238 152 238 158 262M242 262C248 238 278 238 284 262" strokeWidth={9} />
          <path d="M160 328H240C238 356 222 370 200 370S162 356 160 328Z" fill="var(--foreground)" />
          <path d="M178 360C186 346 214 346 222 360C212 368 188 368 178 360Z" fill="var(--danger)" stroke="none" />
        </g>
      </g>

      {/* Di depan badan, tetapi dipotong di tengah lubang: koinnya tampak masuk ke dalam, bukan ke belakang */}
      <clipPath id="piggy-slot">
        <rect x="-600" y="-600" width="1600" height="799" />
      </clipPath>
      <g clipPath="url(#piggy-slot)">
        <g className="origin-[200px_92px] piggy-coin">
          <Coin cx={200} cy={92} r={30} />
        </g>
      </g>
      {scene && (
        <g className="piggy-hand">
          {/* Lengannya dibuat panjang supaya ujungnya terpotong tepi section */}
          <path d="M537-134L285 46" strokeWidth={64} strokeLinecap="butt" />
          <path d="M537-134L288 44" stroke="var(--info)" strokeWidth={56} strokeLinecap="butt" />
          <path
            d="M269 18C247 24 229 40 219 58C213 70 225 80 237 72L253 62C243 76 233 88 231 100C230 114 247 118 255 106L271 84C289 84 307 72 311 58Z"
            fill="#f2b98a"
          />
          <path d="M263 12L317 66" strokeWidth={22} />
          <path d="M263 12L317 66" stroke="var(--secondary-background)" strokeWidth={14} />
        </g>
      )}

      <g transform="translate(200 196)">
        {PIGGY_HEARTS.map(({ to, size, fill }) => (
          <g key={to} className="piggy-heart [transform:var(--heart-to)]" style={{ "--heart-to": to } as CSSProperties}>
            <path d={HEART} transform={`scale(${size})`} strokeWidth={4 / size} fill={fill} />
          </g>
        ))}
      </g>
    </Art>
  );
}

/** Tumpukan koin setinggi `count`; alasnya selalu di tepi bawah supaya beberapa tumpukan sejajar. */
export function CoinStack({ count, className }: { count: number; className?: string }) {
  return (
    <Art viewBox="0 0 80 90" className={className}>
      {Array.from({ length: count }, (_, i) => (
        <path key={i} d="M12 70V80C12 92 68 92 68 80V70" transform={`translate(0 ${-13 * i})`} fill="var(--warning)" />
      ))}
      <ellipse cx="40" cy={70 - 13 * (count - 1)} rx="28" ry="10" fill="var(--warning)" />
    </Art>
  );
}

/** Baris koin di dalam CoinJar, dari dasar ke atas. */
const COIN_JAR_ROWS: { cy: number; cxs: number[] }[] = [
  { cy: 158, cxs: [42, 67, 92, 117] },
  { cy: 138, cxs: [54, 79, 104] },
  { cy: 118, cxs: [42, 67, 92, 117] },
  { cy: 98, cxs: [54, 79, 104] },
  { cy: 78, cxs: [42, 67, 92, 117] },
];

/** Toples terbuka yang terisi `level` baris koin (1 sampai 5). Sekeping koin jatuh setiap `dropKey` berubah. */
export function CoinJar({ level, dropKey, className }: { level: number; dropKey: number; className?: string }) {
  return (
    <Art viewBox="0 0 160 180" className={className}>
      <rect x="18" y="48" width="124" height="128" rx="24" fill="var(--secondary-background)" />
      {COIN_JAR_ROWS.slice(0, level).map(({ cy, cxs }) =>
        cxs.map((cx) => <Coin key={`${cx}-${cy}`} cx={cx} cy={cy} r={13} />)
      )}
      <g key={dropKey} className="coin-drop opacity-0">
        <Coin cx={80} cy={64} r={15} />
      </g>
      <rect x="30" y="34" width="100" height="18" rx="6" fill="var(--main)" />
    </Art>
  );
}

/** Papan catatan dan perisai tercentang: pemeriksaan oleh admin. Berdiri di tepi bawah pembungkusnya. */
export function ReviewArt({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 190 130" className={cn("[clip-path:inset(-50%_-50%_0)]", className)}>
      <rect x="22" y="18" width="104" height="130" rx="8" fill="var(--warning)" />
      <rect x="34" y="32" width="80" height="116" fill="var(--secondary-background)" />
      <rect x="52" y="8" width="44" height="20" rx="5" fill="var(--highlight)" />
      <path d="M46 52H100M46 70H86M46 88H78M46 106H74" />
      <path d="M134 40C148 50 162 53 174 53V82C174 104 156 118 134 126C112 118 94 104 94 82V53C106 53 120 50 134 40Z" fill="var(--main)" />
      <path d="M116 83L130 97L154 70" strokeWidth={9} />
    </Art>
  );
}

/** Mahkota untuk peringkat pertama. */
export function Crown({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 64 46" className={className}>
      <path d="M8 42L3 12L20 25L32 4L44 25L61 12L56 42Z" fill="var(--warning)" />
      <circle cx="32" cy="32" r="4" fill="var(--danger)" strokeWidth={3} />
    </Art>
  );
}

/** Daun laurel dari pangkal ke ujung: letaknya pada lingkaran dalam derajat dari titik bawah, dan ukurannya. */
const LAUREL_LEAVES = [
  { angle: 22, size: 0.8 },
  { angle: 46, size: 0.95 },
  { angle: 70, size: 1 },
  { angle: 94, size: 1 },
  { angle: 118, size: 0.9 },
  { angle: 140, size: 0.75 },
];

/** Rangkaian laurel emas di sekeliling foto juara; daunnya tumbuh satu per satu bersama animasi podium. */
export function Laurel({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 120 120" strokeWidth={3} className={className}>
      {[undefined, "translate(120 0) scale(-1 1)"].map((side) => (
        <g key={side ?? "left"} transform={side}>
          <g className="origin-[60px_110px] laurel-sway">
            <path d="M60 110C32 110 10 88 10 60C10 44 17 31 28 22" className="origin-[60px_110px] laurel-leaf" style={{ "--leaf-delay": "0ms" } as CSSProperties} />
            {LAUREL_LEAVES.map(({ angle, size }, i) => {
              const radians = (angle * Math.PI) / 180;
              const x = (60 - 50 * Math.sin(radians)).toFixed(1);
              const y = (60 + 50 * Math.cos(radians)).toFixed(1);
              return (
                <g key={angle} transform={`translate(${x} ${y}) rotate(${angle - 118}) scale(${size})`}>
                  <path
                    d="M0 2C9-4 11-16 0-27C-11-16-9-4 0 2Z"
                    fill="var(--warning)"
                    className="laurel-leaf"
                    style={{ "--leaf-delay": `${i * 110}ms` } as CSSProperties}
                  />
                </g>
              );
            })}
          </g>
        </g>
      ))}
    </Art>
  );
}

/** Balon percakapan untuk bagian tanya jawab. `scene`: bergerak dan dijawab balon kedua. */
export function QuestionBubble({ scene = false, className }: { scene?: boolean; className?: string }) {
  const bubble = "M22 6H158C168 6 174 12 174 22V92C174 102 168 108 158 108H84L50 138V108H22C12 108 6 102 6 92V22C6 12 12 6 22 6Z";
  return (
    <Art viewBox={scene ? "0 0 190 232" : "0 0 186 150"} className={className}>
      <g className={cn(scene && "origin-[50px_138px] faq-ask")}>
        <path d={bubble} transform="translate(7 7)" fill="var(--foreground)" />
        <path d={bubble} fill="var(--highlight)" />
        <path d="M72 44C72 22 108 22 108 44C108 58 90 57 90 71" strokeWidth={11} />
        <circle cx="90" cy="89" r="4" fill="var(--foreground)" />
      </g>
      {scene && <AnswerBubble />}
    </Art>
  );
}

function AnswerBubble() {
  const bubble =
    "M88 134H170C176 134 180 138 180 144V192C180 198 176 202 170 202H166L170 222L142 202H88C82 202 78 198 78 192V144C78 138 82 134 88 134Z";
  return (
    <g className="origin-[170px_222px] faq-answer">
      <path d={bubble} transform="translate(6 6)" fill="var(--foreground)" />
      <path d={bubble} fill="var(--main)" />
      {/* Tanpa animasi yang terlihat hanya centangnya */}
      <g className="faq-typing opacity-0" fill="var(--foreground)" stroke="none">
        {[106, 129, 152].map((cx, i) => (
          <circle key={cx} cx={cx} cy="172" r="6.5" className="faq-dot" style={{ animationDelay: `${i * 130}ms` }} />
        ))}
      </g>
      <path d="M110 168L124 182L149 155" strokeWidth={10} className="origin-[129px_168px] faq-check" />
    </g>
  );
}

function StepArt({ children }: { children: ReactNode }) {
  return (
    <Art
      viewBox="0 0 80 80"
      strokeWidth={3.5}
      className="size-20 transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
    >
      {children}
    </Art>
  );
}

const SMALL_HEART = <path d={HEART} transform="scale(0.2)" strokeWidth={14} fill="var(--danger)" />;

/** Gambar pendukung tiap langkah "Cara kerja". */
export const STEP_ART = {
  search: (
    <StepArt>
      <path d="M52 52L70 70" strokeWidth={14} />
      <path d="M54 54L70 70" stroke="var(--highlight)" strokeWidth={7} />
      <circle cx="35" cy="35" r="26" fill="var(--info)" />
      <circle cx="35" cy="35" r="18" fill="var(--secondary-background)" />
      <g transform="translate(35 36)">{SMALL_HEART}</g>
    </StepArt>
  ),
  donate: (
    <StepArt>
      <path d="M10 44H70V68C70 72 68 74 64 74H16C12 74 10 72 10 68Z" fill="var(--highlight)" />
      <rect x="6" y="34" width="68" height="14" rx="3" fill="var(--secondary-background)" />
      <path d="M26 41H54" strokeWidth={6} />
      <path d="M22 38V22C22 12 30 5 40 5S58 12 58 22V38Z" fill="var(--warning)" />
      <text x="40" y="29" textAnchor="middle" fontSize="15" fontWeight={800} fill="var(--foreground)" stroke="none">
        Rp
      </text>
      <g transform="translate(40 61)">{SMALL_HEART}</g>
    </StepArt>
  ),
  login: (
    <StepArt>
      <rect x="30" y="6" width="42" height="68" rx="4" fill="var(--accent)" />
      <path d="M40 16H72V74H40Z" fill="var(--secondary-background)" />
      <circle cx="63" cy="46" r="3" fill="var(--foreground)" />
      <path d="M6 34H28V24L48 42L28 60V50H6Z" fill="var(--main)" />
    </StepArt>
  ),
  verify: (
    <StepArt>
      <rect x="4" y="16" width="66" height="48" rx="5" fill="var(--info)" />
      <rect x="12" y="26" width="22" height="28" rx="2" fill="var(--secondary-background)" />
      <circle cx="23" cy="36" r="5" fill="var(--highlight)" />
      <path d="M15 54C15 46 31 46 31 54" fill="var(--highlight)" />
      <path d="M43 30H60M43 40H54" />
      <circle cx="64" cy="60" r="13" fill="var(--main)" />
      <path d="M58 60L62 64L70 56" />
    </StepArt>
  ),
  propose: (
    <StepArt>
      <path d="M14 6H48L64 22V70C64 73 63 74 60 74H14C11 74 10 73 10 70V10C10 7 11 6 14 6Z" fill="var(--secondary-background)" />
      <path d="M48 6V22H64Z" fill="var(--highlight)" />
      <path d="M20 36H46M20 48H40M20 60H32" />
      <path d="M44 66L46 54L68 32L77 41L55 63Z" fill="var(--warning)" />
    </StepArt>
  ),
  withdraw: (
    <StepArt>
      <rect x="18" y="8" width="44" height="30" rx="3" fill="var(--main)" />
      <circle cx="40" cy="20" r="6" fill="var(--secondary-background)" />
      <path d="M6 28H66C70 28 72 30 72 34V68C72 72 70 74 66 74H12C8 74 6 72 6 68Z" fill="var(--accent)" />
      <path d="M50 42H76V60H50C45 60 42 56 42 51S45 42 50 42Z" fill="var(--warning)" />
      <circle cx="53" cy="51" r="2" fill="var(--foreground)" />
    </StepArt>
  ),
};

const CONTACT_ART = {
  email: (
    <>
      <rect x="5" y="16" width="70" height="52" rx="6" fill="var(--info)" />
      <path d="M8 18H72L45 45C42 48 38 48 35 45Z" fill="var(--secondary-background)" />
      <g transform="translate(40 47)">{SMALL_HEART}</g>
    </>
  ),
  whatsapp: (
    <>
      <path d="M41 6C60 6 75 20 75 38S60 70 41 70C35 70 29 69 24 66L7 74L13 57C9 52 7 45 7 38C7 20 22 6 41 6Z" fill="var(--main)" />
      <path
        d="M30 21H35C37 21 38 22 38 24V30C38 32 37 33 34 35C36 40 39 43 44 45C46 42 47 41 49 41H55C57 41 58 42 58 44V49C58 53 55 55 51 55C36 54 25 43 24 28C24 24 26 21 30 21Z"
        fill="var(--secondary-background)"
      />
    </>
  ),
  instagram: (
    <>
      <rect x="7" y="7" width="66" height="66" rx="16" fill="var(--highlight)" />
      <circle cx="40" cy="42" r="18" fill="var(--secondary-background)" />
      <circle cx="40" cy="42" r="8" fill="var(--accent)" />
      <circle cx="60" cy="20" r="4" fill="var(--warning)" strokeWidth={3} />
    </>
  ),
  address: (
    <>
      <path d="M16 50H64L75 74H5Z" fill="var(--main)" />
      <path d="M40 66C28 50 18 41 18 27C18 14 27 5 40 5S62 14 62 27C62 41 52 50 40 66Z" fill="var(--danger)" />
      <circle cx="40" cy="27" r="9" fill="var(--secondary-background)" />
    </>
  ),
  hours: (
    <>
      <path d="M22 64L14 74M58 64L66 74" strokeWidth={7} />
      <path d="M8 27C3 16 16 4 27 11Z" fill="var(--accent)" />
      <path d="M72 27C77 16 64 4 53 11Z" fill="var(--accent)" />
      <circle cx="40" cy="42" r="29" fill="var(--warning)" />
      <circle cx="40" cy="42" r="19" fill="var(--secondary-background)" />
      <path d="M40 31V42L48 47" />
    </>
  ),
};

export type ContactArtName = keyof typeof CONTACT_ART;

/** Ikon tiap jenis kontak; garisnya agak tebal supaya tetap terbaca sekecil ikon footer. */
export function ContactArt({ name, className }: { name: ContactArtName; className?: string }) {
  return (
    <Art viewBox="0 0 80 80" strokeWidth={4.5} className={cn("shrink-0", className)}>
      {CONTACT_ART[name]}
    </Art>
  );
}

const CARD_PAGE = "M120 130C96 114 64 112 34 118V58C64 52 96 54 120 70Z";
const CARD_MIRROR = "translate(240 0) scale(-1 1)";

/** Gambar utama Thank You Card, satu untuk tiap jenis kebutuhan. */
const CARD_ART = {
  learning: (
    <>
      <path d="M26 66V128C62 120 94 124 120 140C146 124 178 120 214 128V66Z" fill="var(--danger)" />
      {[undefined, CARD_MIRROR].map((side) => (
        <g key={side ?? "left"} transform={side}>
          <path d={CARD_PAGE} fill="var(--secondary-background)" />
          <path d="M50 74C68 71 86 73 102 79M50 90C68 87 86 89 102 95" strokeWidth={3} />
        </g>
      ))}
      <GraduationCap transform="translate(120 32) scale(0.9)" />
      <g transform="translate(206 92) rotate(24)">
        <path d="M-9-52H9V22L0 42L-9 22Z" fill="var(--warning)" />
        <path d="M-9-52V-38H9V-52Z" fill="var(--highlight)" />
        <path d="M-9 22H9" />
      </g>
    </>
  ),
  health: (
    <>
      <path d="M-26 84H6L16 60L30 108L38 84H202L210 60L224 108L234 84H266" strokeWidth={13} />
      <path d="M-26 84H6L16 60L30 108L38 84H202L210 60L224 108L234 84H266" stroke="var(--main)" strokeWidth={5} />
      <path d={HEART} transform="translate(120 80) scale(1.15)" fill="var(--danger)" />
      <path d="M86 70C90 60 102 60 106 70M134 70C138 60 150 60 154 70" strokeWidth={5} />
      <path d="M108 84C112 96 128 96 132 84Z" fill="var(--foreground)" />
      <g transform="translate(74 34) rotate(-38)">
        <rect x="-28" y="-11" width="56" height="22" rx="11" fill="var(--warning)" />
        <path d="M-10-11V11M10-11V11" strokeWidth={3} />
      </g>
      <circle cx="180" cy="116" r="24" fill="var(--secondary-background)" />
      <path d="M180 104V128M168 116H192" stroke="var(--main)" strokeWidth={9} />
    </>
  ),
  shelter: (
    <>
      <path d="M34 48V62M18 86V100M214 40V54M226 82V96M196 108V122M48 118V132" strokeWidth={13} />
      <path d="M34 48V62M18 86V100M214 40V54M226 82V96M196 108V122M48 118V132" stroke="var(--info)" strokeWidth={6} />
      <path d="M120 78V124C120 142 92 142 92 124" strokeWidth={13} />
      <path d="M120 78V124C120 142 92 142 92 124" stroke="var(--highlight)" strokeWidth={5} />
      <path
        d="M46 80C46 36 80 14 120 14S194 36 194 80C182 69 168 69 157 80C145 69 132 69 120 80C108 69 95 69 83 80C72 69 58 69 46 80Z"
        fill="var(--warning)"
      />
      <path d="M83 80C84 52 98 26 120 14C142 26 156 52 157 80C145 69 132 69 120 80C108 69 95 69 83 80Z" fill="var(--secondary-background)" />
      <path d="M120 14V4" />
      <path d={HEART} transform="translate(156 112) scale(0.46)" strokeWidth={8} fill="var(--danger)" />
    </>
  ),
  food: (
    <>
      <path d="M92 34C84 26 100 18 92 8M120 28C112 20 128 12 120 2M148 34C140 26 156 18 148 8" />
      <path d="M150 74L206 22M162 80L218 34" strokeWidth={11} />
      <path d="M150 74L206 22M162 80L218 34" stroke="var(--bronze)" strokeWidth={4} />
      <path d="M62 88C64 70 76 62 88 62C92 48 106 44 118 48C130 42 146 48 150 60C166 60 176 72 178 88Z" fill="var(--secondary-background)" />
      <path d={HEART} transform="translate(112 72) scale(0.24)" strokeWidth={12} fill="var(--danger)" />
      <path d="M48 86H192C192 118 172 134 148 136V142H92V136C68 134 48 118 48 86Z" fill="var(--info)" />
      <path d="M76 108C84 100 92 100 100 108S116 116 124 108S140 100 148 108S160 114 166 108" stroke="var(--secondary-background)" strokeWidth={6} />
    </>
  ),
  home: (
    <>
      <path d="M148 52V26H166V68" fill="var(--bronze)" />
      <path d="M74 72H166V140H74Z" fill="var(--secondary-background)" />
      <path d="M58 78L120 24L182 78Z" fill="var(--danger)" />
      <path d={HEART} transform="translate(120 60) scale(0.2)" strokeWidth={14} fill="var(--secondary-background)" />
      <path d="M106 140V106C106 90 134 90 134 106V140Z" fill="var(--warning)" />
      <circle cx="127" cy="120" r="2.5" fill="var(--foreground)" />
      <rect x="83" y="92" width="16" height="16" fill="var(--info)" />
      <rect x="141" y="92" width="16" height="16" fill="var(--info)" />
      <path d="M36 140V110M204 140V114" strokeWidth={7} />
      <circle cx="36" cy="94" r="22" fill="var(--main)" />
      <circle cx="204" cy="100" r="19" fill="var(--main)" />
      <path d="M14 140H226" strokeWidth={6} />
    </>
  ),
  care: (
    <>
      <path d="M120 116V58" strokeWidth={12} />
      <path d="M120 116V58" stroke="var(--main)" strokeWidth={4} />
      <path d="M120 92C96 92 80 78 80 58C104 56 120 70 120 92Z" fill="var(--main)" />
      <path d="M120 80C144 80 160 66 160 46C136 44 120 58 120 80Z" fill="var(--main)" />
      <path d={HEART} transform="translate(120 34) scale(0.42)" strokeWidth={9} fill="var(--danger)" />
      <path d="M78 112C92 100 148 100 162 112L150 124H90Z" fill="var(--bronze)" />
      <path d="M14 84L44 74L58 104L26 120Z" fill="var(--info)" />
      <path d="M226 84L196 74L182 104L214 120Z" fill="var(--highlight)" />
      <path d="M120 144C82 146 52 132 42 102C40 92 52 88 58 96C64 106 76 112 90 112C104 112 116 116 120 124Z" fill="#f2b98a" />
      <path d="M120 144C158 146 188 132 198 102C200 92 188 88 182 96C176 106 164 112 150 112C136 112 124 116 120 124Z" fill="#8d5a3b" />
    </>
  ),
};

export type CardArtName = keyof typeof CARD_ART;

export function CardArt({ name, className }: { name: CardArtName; className?: string }) {
  return (
    <Art viewBox="0 0 240 150" className={className}>
      {CARD_ART[name]}
    </Art>
  );
}

/** Surat terima kasih yang keluar dari amplopnya. */
export function ThankYouLetter({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 200 184" className={className}>
      <path d="M16 88L100 24L184 88V174H16Z" fill="var(--highlight)" />
      <g className="transition-transform duration-700 ease-out group-hover/impact:-translate-y-2 motion-reduce:transition-none motion-reduce:group-hover/impact:translate-y-0">
        <rect x="42" y="8" width="116" height="140" rx="5" fill="var(--secondary-background)" />
        <path d={HEART} transform="translate(100 56) scale(0.52)" strokeWidth={7.5} fill="var(--danger)" />
        <path d="M66 98H134M82 112H118" />
      </g>
      <path d="M16 88L100 142L184 88V170C184 174 182 176 178 176H22C18 176 16 174 16 170Z" fill="var(--warning)" />
      <path d="M19 174L76 127M181 174L124 127" />
    </Art>
  );
}

const IMPACT_ART = {
  total: <Coin cx={40} cy={40} r={32} />,
  campaigns: <GraduationCap transform="translate(38 34) scale(0.62)" />,
  donations: <path d={HEART} transform="translate(40 41) scale(0.6)" strokeWidth={7} fill="var(--danger)" />,
};

/** Gambar kecil untuk tiap angka dampak donatur. */
export function ImpactArt({ name, className }: { name: keyof typeof IMPACT_ART; className?: string }) {
  return (
    <Art viewBox="0 0 80 80" className={cn("shrink-0", className)}>
      {IMPACT_ART[name]}
    </Art>
  );
}

const STAT_ART = {
  /** Tumpukan koin yang meninggi dengan panah naik: uang yang terus terkumpul. */
  raised: (
    <>
      {[2, 4, 6].map((count, column) =>
        Array.from({ length: count }, (_, i) => (
          <rect
            key={`${column}-${i}`}
            x={4 + column * 26}
            y={67 - i * 8}
            width="20"
            height="8"
            rx="3"
            fill="var(--warning)"
          />
        ))
      )}
      <path d="M6 44L26 26L42 32L70 8M55 6L71 7L70 22" strokeWidth={5} />
    </>
  ),
  /** Sekelompok orang. */
  donors: (
    <>
      <circle cx="19" cy="25" r="9" fill="var(--highlight)" />
      <path d="M3 66V56C3 45 9 39 19 39S35 45 35 56V66Z" fill="var(--highlight)" />
      <circle cx="61" cy="25" r="9" fill="var(--info)" />
      <path d="M45 66V56C45 45 51 39 61 39S77 45 77 56V66Z" fill="var(--info)" />
      <circle cx="40" cy="31" r="12" fill="var(--warning)" />
      <path d="M18 75V67C18 54 26 48 40 48S62 54 62 67V75Z" fill="var(--warning)" />
    </>
  ),
  /** Diagram batang dengan hati: seberapa sering orang berdonasi. */
  donations: (
    <>
      <rect x="8" y="55" width="18" height="20" fill="var(--main)" />
      <rect x="31" y="43" width="18" height="32" fill="var(--main)" />
      <rect x="54" y="25" width="18" height="50" fill="var(--main)" />
      <path d="M2 75H78" />
      <path d={HEART} transform="translate(24 20) scale(0.28)" strokeWidth={13} fill="var(--danger)" />
    </>
  ),
  /** Pengeras suara: kampanye yang sedang disuarakan. */
  campaigns: (
    <g transform="rotate(-8 40 40)">
      <path d="M17 46L23 70H36L30 46Z" fill="var(--warning)" />
      <path d="M14 28H30V48H14C4 48 4 28 14 28Z" fill="var(--secondary-background)" />
      <path d="M30 28L60 10V66L30 48Z" fill="var(--accent)" />
      <path d="M68 24L76 18M70 38H80M68 52L76 58" />
    </g>
  ),
};

/** Gambar untuk angka statistik situs di landing page. */
export function StatArt({ name, className }: { name: keyof typeof STAT_ART; className?: string }) {
  return (
    <Art viewBox="0 0 80 80" className={cn("shrink-0", className)}>
      {STAT_ART[name]}
    </Art>
  );
}

/** Gembok berwajah yang dibuka kunci; matanya terpejam (`shy`) selama password diketik. Berdiri di tepi bawah pembungkusnya. */
export function LoginLock({ shy, className }: { shy: boolean; className?: string }) {
  return (
    <Art viewBox="0 0 420 316" className={className}>
      {/* Balon password */}
      <g transform="translate(-14 -10)">
        <path d="M22 24H126C136 24 142 30 142 40V66C142 76 136 82 126 82H114L122 104L90 82H22C12 82 6 76 6 66V40C6 30 12 24 22 24Z" fill="var(--secondary-background)" />
        <g fill="var(--foreground)" stroke="none">
          {[32, 60, 88, 116].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy="53"
              r="8"
              className="origin-center password-dot [transform-box:fill-box]"
              style={{ animationDelay: `${i * 260}ms` }}
            />
          ))}
        </g>
      </g>

      <g className="origin-[210px_310px] lock-hop">
        {/* Kunci; batangnya tertutup badan gembok saat masuk */}
        <g className="origin-[330px_232px] lock-key">
          <path d="M262 232H342M296 232V252M314 232V246" strokeWidth={20} strokeLinecap="butt" />
          <path d="M262 232H342M296 232V249M314 232V243" stroke="var(--highlight)" strokeWidth={12} strokeLinecap="butt" />
          <path d="M368 204A28 28 0 1 1 367.9 204ZM372 222A10 10 0 1 0 372.1 222Z" fill="var(--highlight)" fillRule="evenodd" />
        </g>

        <g className="origin-[160px_160px] lock-shackle">
          <path d="M160 196V112A50 50 0 0 1 260 112V158" strokeWidth={34} strokeLinecap="butt" />
          <path d="M160 196V112A50 50 0 0 1 260 112V154" stroke="var(--silver)" strokeWidth={26} strokeLinecap="butt" />
        </g>

        {/* Bayangan keras */}
        <rect x="130" y="160" width="172" height="154" rx="28" fill="var(--foreground)" />
        <rect x="122" y="152" width="172" height="154" rx="28" fill="var(--warning)" />
        <path d="M140 194V180C140 174 144 170 150 170H164" stroke="var(--secondary-background)" strokeWidth={7} />

        {shy ? (
          <path d="M164 224C170 232 182 232 188 224M228 224C234 232 246 232 252 224" strokeWidth={6} />
        ) : (
          <g fill="var(--foreground)" stroke="none">
            <circle cx="176" cy="222" r="9" />
            <circle cx="240" cy="222" r="9" />
            <g fill="var(--secondary-background)">
              <circle cx="179" cy="219" r="3" />
              <circle cx="243" cy="219" r="3" />
            </g>
          </g>
        )}
        <g fill="var(--danger)" stroke="none">
          <ellipse cx="156" cy="246" rx="11" ry="7" />
          <ellipse cx="260" cy="246" rx="11" ry="7" />
        </g>
        {/* Mulutnya lubang kunci */}
        <path d="M208 240A12 12 0 0 1 216 261L220 280H196L200 261A12 12 0 0 1 208 240Z" fill="var(--foreground)" />
      </g>
    </Art>
  );
}

const CHAIN_LINKS = Array.from({ length: 12 }, (_, i) => i * 38 - 209);

/** Seutas rantai yang ditarik masuk dari `from` (px pada SVG), miring sebesar `angle` derajat. */
function Chain({ angle, from }: { angle: number; from: number }) {
  return (
    <g transform={`translate(210 130) rotate(${angle})`}>
      <g className="chain-pull" style={{ "--chain-from": `${from}px` } as CSSProperties}>
        {CHAIN_LINKS.map((x, i) =>
          i % 2 === 0 ? (
            <g key={x}>
              <rect x={x - 25} y="-13" width="50" height="26" rx="13" strokeWidth={16} />
              <rect x={x - 25} y="-13" width="50" height="26" rx="13" stroke="var(--silver)" strokeWidth={8} />
            </g>
          ) : (
            <rect key={x} x={x - 20} y="-6" width="40" height="12" rx="6" fill="var(--silver)" />
          )
        )}
      </g>
    </g>
  );
}

/** Gembok tertidur yang dirantai, untuk fitur yang dikunci. Rantainya melewati tepi, jadi pembungkusnya memakai `overflow-clip`. */
export function ChainedLock({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 420 260" className={className}>
      <Chain angle={-20} from={-480} />
      <Chain angle={20} from={480} />
      <g className="origin-[210px_70px] chain-rattle">
        <g className="origin-[255px_110px] chain-snap">
          <path d="M165 130V82A45 45 0 0 1 255 82V130" strokeWidth={32} strokeLinecap="butt" />
          <path d="M165 130V82A45 45 0 0 1 255 82V130" stroke="var(--silver)" strokeWidth={24} strokeLinecap="butt" />
        </g>
        {/* Bayangan keras */}
        <rect x="138" y="118" width="160" height="132" rx="26" fill="var(--foreground)" />
        <rect x="130" y="110" width="160" height="132" rx="26" fill="var(--warning)" />
        <path d="M148 148V138C148 132 152 128 158 128H172" stroke="var(--secondary-background)" strokeWidth={7} />
        <path d="M168 170C174 178 186 178 192 170M228 170C234 178 246 178 252 170" strokeWidth={6} />
        <g fill="var(--danger)" stroke="none">
          <ellipse cx="160" cy="192" rx="11" ry="7" />
          <ellipse cx="260" cy="192" rx="11" ry="7" />
        </g>
        <path d="M210 184A11 11 0 0 1 217 203L221 220H199L203 203A11 11 0 0 1 210 184Z" fill="var(--foreground)" />
      </g>
      <g strokeWidth={7}>
        <path d="M286 26H302L286 44H302" className="decor-float" />
        <path d="M318-6H342L318 20H342" className="decor-float [animation-delay:-1.6s]" />
      </g>
    </Art>
  );
}

const MASCOT_FILL = { danger: "var(--danger)", question: "var(--info)" };

/** Ekspresi maskot; yang tampil mengikuti tombol yang disorot (`picks-yes` dan `picks-no` di globals.css). */
const MASCOT_MOUTH = {
  happy: <path d="M48 58C52 70 68 70 72 58Z" fill="var(--foreground)" />,
  shocked: <ellipse cx="60" cy="63" rx="7" ry="8" fill="var(--foreground)" />,
  sad: <path d="M50 66C54 58 66 58 70 66" />,
  flat: <path d="M50 62H70" />,
  smile: <path d="M50 59C54 66 66 66 70 59" />,
};

const MASCOT_MOODS = {
  danger: { idle: MASCOT_MOUTH.flat, yes: MASCOT_MOUTH.shocked, no: MASCOT_MOUTH.happy },
  question: { idle: MASCOT_MOUTH.smile, yes: MASCOT_MOUTH.happy, no: MASCOT_MOUTH.sad },
};

/** Maskot rambu untuk dialog konfirmasi: rambu stop yang cemas, atau rambu bulat yang penasaran. */
export function ConfirmMascot({ tone, className }: { tone: keyof typeof MASCOT_MOODS; className?: string }) {
  const danger = tone === "danger";
  const mood = MASCOT_MOODS[tone];
  const fill = MASCOT_FILL[tone];

  return (
    <Art viewBox="0 0 120 120" className={className}>
      <g className={cn("origin-bottom", danger ? "picks-yes:confirm-tremble" : "picks-yes:confirm-hop")}>
        {danger ? (
          <>
            <path d="M38 5H82L115 38V82L82 115H38L5 82V38Z" fill={fill} />
            <path d="M42 14H78L106 42V78L78 106H42L14 78V42Z" stroke="var(--secondary-background)" strokeWidth={5} />
          </>
        ) : (
          <>
            <circle cx="60" cy="60" r="55" fill={fill} />
            <circle cx="60" cy="60" r="45" stroke="var(--secondary-background)" strokeWidth={5} />
          </>
        )}
        {/* Alis */}
        <path
          d={danger ? "M34 30L46 26M86 30L74 26" : "M34 27C38 23 44 23 47 26M73 24C77 20 83 20 87 24"}
          className="transition-transform duration-200 picks-yes:-translate-y-1 motion-reduce:transition-none"
        />
        {[41, 79].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="43" r="10" fill="var(--secondary-background)" />
            {/* Bola mata melirik ke tombol yang disorot */}
            <circle
              cx={cx}
              cy="45"
              r="5"
              fill="var(--foreground)"
              stroke="none"
              className="transition-transform duration-200 picks-no:-translate-x-1 picks-yes:translate-x-1 motion-reduce:transition-none"
            />
          </g>
        ))}
        <g className="picks-no:hidden picks-yes:hidden">{mood.idle}</g>
        <g className="hidden picks-yes:block">{mood.yes}</g>
        <g className="hidden picks-no:block">{mood.no}</g>
      </g>
    </Art>
  );
}

/** Tangan maskot yang memegang tepi atas dialog. */
export function MascotHand({ tone, className }: { tone: keyof typeof MASCOT_FILL; className?: string }) {
  return (
    <Art viewBox="0 0 36 30" className={className}>
      <rect x="2" y="2" width="32" height="26" rx="12" fill={MASCOT_FILL[tone]} />
      <path d="M13 15V26M23 15V26" />
    </Art>
  );
}

/** Kartu mahasiswa bertali; digantung di tepi atas section. */
export function StudentCard({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 130 290" className={cn("origin-top decor-swing", className)}>
      <path d="M65-40V118" strokeWidth={16} strokeLinecap="butt" />
      <path d="M65-40V118" stroke="var(--danger)" strokeWidth={9} strokeLinecap="butt" />
      <rect x="14" y="130" width="110" height="154" rx="10" fill="var(--foreground)" />
      <rect x="8" y="124" width="110" height="154" rx="10" fill="var(--secondary-background)" />
      <path d="M8 156V134C8 128 12 124 18 124H108C114 124 118 128 118 134V156Z" fill="var(--info)" />
      <rect x="52" y="110" width="26" height="24" rx="5" fill="var(--silver)" />
      <rect x="36" y="168" width="54" height="54" rx="6" fill="var(--highlight)" />
      <path d="M42 222C42 206 50 202 63 202S84 206 84 222" fill="var(--accent)" />
      <circle cx="63" cy="190" r="12" fill="var(--warning)" />
      <path d="M30 240H96M42 256H84" strokeWidth={6} />
    </Art>
  );
}

/** Pemindai sidik jari dengan garis yang naik turun. */
export function FingerprintPad({ className }: { className?: string }) {
  return (
    <Art viewBox="0 0 120 120" className={className}>
      <rect x="14" y="14" width="104" height="104" rx="20" fill="var(--foreground)" />
      <rect x="6" y="6" width="104" height="104" rx="20" fill="var(--accent)" />
      <path
        d="M30 74V54A28 28 0 0 1 86 54V70M41 84V55A17 17 0 0 1 75 55V78M52 90V56A6 6 0 0 1 64 56V90M75 90V89"
        strokeWidth={5}
      />
      <path d="M18 58H98" stroke="var(--warning)" strokeWidth={6} className="scan-line" />
    </Art>
  );
}
