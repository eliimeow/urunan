const BASE = "font-semibold";

/** Satu komponen untuk semua deretan tombol tab; tampilannya dipilih lewat `variant`. */
const VARIANTS = {
  primary: {
    base: "rounded-xl px-4 py-2 text-xs",
    active: "bg-emerald-600 text-white",
    inactive: "border border-slate-200 bg-white text-slate-700",
  },
  dark: {
    base: "rounded-xl px-4 py-2 text-xs",
    active: "bg-slate-900 text-white",
    inactive: "border border-slate-200 bg-white text-slate-700",
  },
  content: {
    base: "rounded-lg px-3.5 py-1.5 text-sm",
    active: "bg-emerald-600 text-white",
    inactive: "text-slate-600 hover:bg-slate-100",
  },
  segmented: {
    base: "rounded-lg px-4 py-1.5 text-xs",
    active: "bg-emerald-600 text-white",
    inactive: "text-slate-600",
  },
  auth: {
    base: "flex-1 rounded-lg py-2 text-sm transition",
    active: "bg-white text-slate-900 shadow-sm",
    inactive: "text-slate-600",
  },
  chip: {
    base: "rounded-full px-3.5 py-1.5 text-xs transition",
    active: "bg-emerald-600 text-white",
    inactive: "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100",
  },
};

export interface TabItem<T extends string> {
  value: T;
  label: string;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant: keyof typeof VARIANTS;
}

export function Tabs<T extends string>({ items, value, onChange, variant }: TabsProps<T>) {
  const styles = VARIANTS[variant];
  return (
    <>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onChange(item.value)}
          className={`${BASE} ${styles.base} ${item.value === value ? styles.active : styles.inactive}`}
        >
          {item.label}
        </button>
      ))}
    </>
  );
}
