import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Hint } from "@/components/common/Hint";
import { Button } from "@/components/ui/button";
import { getTheme, setTheme, subscribeTheme } from "@/lib/theme";

/** Tombol mode terang dan gelap. Ikonnya diatur CSS, jadi sudah benar sebelum React berjalan. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light");
  const next = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Ganti ke mode gelap" : "Ganti ke mode terang";

  return (
    <Hint label={label} side="bottom">
      <Button
        size="icon-sm"
        aria-label={label}
        onClick={(event) => setTheme(next, event.currentTarget)}
        className="shrink-0 bg-warning dark:bg-accent"
      >
        <Sun aria-hidden="true" className="dark:hidden" />
        <Moon aria-hidden="true" className="not-dark:hidden" />
      </Button>
    </Hint>
  );
}
