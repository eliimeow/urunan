import type { ReactNode, SVGProps } from "react";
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

/** Balon percakapan untuk bagian tanya jawab. */
export function QuestionBubble({ className }: { className?: string }) {
  const bubble = "M22 6H158C168 6 174 12 174 22V92C174 102 168 108 158 108H84L50 138V108H22C12 108 6 102 6 92V22C6 12 12 6 22 6Z";
  return (
    <Art viewBox="0 0 186 150" className={className}>
      <path d={bubble} transform="translate(7 7)" fill="var(--foreground)" />
      <path d={bubble} fill="var(--highlight)" />
      <path d="M72 44C72 22 108 22 108 44C108 58 90 57 90 71" strokeWidth={11} />
      <circle cx="90" cy="89" r="4" fill="var(--foreground)" />
    </Art>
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
