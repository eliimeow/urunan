import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { LoadingButton } from "@/components/common/LoadingButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** Label membungkus input, jadi klik pada label langsung memfokuskan input. */
export function Field({ label, error, className, children }: FieldProps) {
  return (
    <Label className={cn("block", className)}>
      <span className="mb-2 block">{label}</span>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </Label>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return <span className="mt-1.5 block text-xs text-invalid">{children}</span>;
}

/** Penanda kolom yang isinya tidak valid. */
export const INVALID_CLASS = "border-invalid";

interface TextFieldProps extends Omit<ComponentProps<"input">, "onChange" | "value"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Kelas untuk pembungkus, misalnya lebar kolom grid. */
  wrapperClassName?: string;
}

export function TextField({ label, onChange, error, wrapperClassName, ...input }: TextFieldProps) {
  return (
    <Field label={label} error={error} className={wrapperClassName}>
      <Input
        {...input}
        aria-invalid={Boolean(error)}
        className={cn(error && INVALID_CLASS)}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

interface PasswordFieldProps extends Omit<TextFieldProps, "type" | "id"> {
  /** Dipanggil saat tombol mata ditekan. */
  onVisibleChange?: (visible: boolean) => void;
}

/** Label tidak membungkus input seperti `Field`, agar nama tombol mata tidak ikut terbaca sebagai label. */
export function PasswordField({ label, onChange, error, wrapperClassName, onVisibleChange, ...input }: PasswordFieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  function toggleVisible() {
    setVisible(!visible);
    onVisibleChange?.(!visible);
  }

  return (
    <div className={wrapperClassName}>
      <Label htmlFor={id} className="mb-2 block">
        {label}
      </Label>
      <div className="relative">
        <Input
          {...input}
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          // Edge punya tombol mata sendiri; disembunyikan agar tidak dobel
          className={cn("pr-11 [&::-ms-reveal]:hidden", error && INVALID_CLASS)}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={`${visible ? "Sembunyikan" : "Tampilkan"} ${label}`}
          onClick={toggleVisible}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Icon aria-hidden="true" className="size-4" />
        </button>
      </div>
      {error && (
        <div id={`${id}-error`} className="font-heading">
          <FieldError>{error}</FieldError>
        </div>
      )}
    </div>
  );
}

export function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div className="sm:col-span-2">
      <LoadingButton type="submit" loading={loading}>
        {children}
      </LoadingButton>
    </div>
  );
}
