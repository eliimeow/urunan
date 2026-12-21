import { CircleAlert, FileText, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { FieldError } from "@/components/common/form";
import {
  Attachment,
  AttachmentAction,
  AttachmentContent,
  AttachmentDescription,
  AttachmentInput,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Label } from "@/components/ui/label";
import { useFilePreview } from "@/hooks/useFilePreview";
import { formatFileSize } from "@/lib/format";

const TYPE_LABELS = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "image/gif": "GIF",
  "application/pdf": "PDF",
};

type FileType = keyof typeof TYPE_LABELS;

const PHOTO_TYPES: FileType[] = ["image/jpeg", "image/png", "image/webp"];

/** Berkas bukti (kampanye dan banding): foto atau PDF, dengan batas yang sama seperti di backend. */
export const PROOF_FILES: Pick<BaseProps, "types" | "maxMB"> = { types: [...PHOTO_TYPES, "application/pdf"], maxMB: 5 };

interface BaseProps {
  label: string;
  /** Jenis berkas yang diterima; harus sama dengan aturan `mimes` di backend. */
  types?: FileType[];
  maxMB?: number;
  required?: boolean;
  error?: string;
}

interface AttachmentFieldProps extends BaseProps {
  value: File | null;
  onChange: (file: File | null) => void;
  /** URL gambar yang sudah tersimpan, tampil selama belum ada berkas baru. */
  current?: string | null;
  onRemoveCurrent?: () => void;
}

/** Input satu berkas dengan pratinjau. Berkas yang jenis atau ukurannya tidak sesuai langsung ditolak. */
export function AttachmentField({ value, onChange, current, onRemoveCurrent, ...field }: AttachmentFieldProps) {
  const remove = value ? () => onChange(null) : current ? onRemoveCurrent : undefined;

  return (
    <AttachmentPicker
      {...field}
      count={value || current ? 1 : 0}
      onPick={([file]) => {
        onChange(file);
        return undefined;
      }}
      onRemove={remove}
      removeLabel={value ? `Batalkan ${value.name}` : "Hapus gambar saat ini"}
    >
      {value ? (
        <FileSummary file={value} />
      ) : (
        current && (
          <>
            <AttachmentMedia>
              <img src={current} alt="" />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>Gambar saat ini</AttachmentTitle>
              <AttachmentDescription>Klik untuk mengganti</AttachmentDescription>
            </AttachmentContent>
          </>
        )
      )}
    </AttachmentPicker>
  );
}

interface AttachmentListFieldProps extends BaseProps {
  value: File[];
  onChange: (files: File[]) => void;
  maxFiles: number;
}

/** Input beberapa berkas; setiap pilihan baru ditambahkan ke daftar. */
export function AttachmentListField({ value, onChange, maxFiles, ...field }: AttachmentListFieldProps) {
  return (
    <div className="min-w-0 space-y-2">
      <AttachmentPicker
        {...field}
        multiple
        count={value.length}
        onPick={(files) => {
          const all = [...value, ...files];
          onChange(all.slice(0, maxFiles));
          return all.length > maxFiles ? `Maksimal ${maxFiles} berkas.` : undefined;
        }}
      />
      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((file, i) => (
            <li key={`${file.name}-${file.lastModified}-${i}`}>
              <Attachment>
                <FileSummary file={file} />
                <AttachmentAction
                  aria-label={`Batalkan ${file.name}`}
                  onClick={() => onChange(value.filter((_, index) => index !== i))}
                >
                  <X />
                </AttachmentAction>
              </Attachment>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface AttachmentPickerProps extends BaseProps {
  multiple?: boolean;
  /** Jumlah berkas yang sudah terisi. */
  count: number;
  /** Menerima berkas yang lolos pemeriksaan; mengembalikan pesan bila sebagian tetap ditolak. */
  onPick: (files: File[]) => string | undefined;
  onRemove?: () => void;
  removeLabel?: string;
  /** Isi lampiran; kosong berarti menampilkan ajakan memilih berkas. */
  children?: ReactNode;
}

function AttachmentPicker({
  label,
  types = PHOTO_TYPES,
  maxMB = 4,
  required,
  error,
  multiple,
  count,
  onPick,
  onRemove,
  removeLabel,
  children,
}: AttachmentPickerProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [rejected, setRejected] = useState<string>();
  const [dragging, setDragging] = useState(false);

  // Pesan penolakan tidak berlaku lagi begitu berkas dikurangi atau form dikosongkan setelah terkirim
  const lastCount = useRef(count);
  useEffect(() => {
    if (count < lastCount.current) setRejected(undefined);
    lastCount.current = count;
  }, [count]);

  const message = rejected ?? error;
  const typeNames = types.map((type) => TYPE_LABELS[type]).join(", ");

  function problemWith(file: File): string | undefined {
    if (!types.some((type) => type === file.type)) return `${file.name} ditolak. Gunakan berkas ${typeNames}.`;
    if (file.size > maxMB * 1024 * 1024) return `${file.name} terlalu besar. Maksimal ${maxMB} MB.`;
    return undefined;
  }

  function pick(files: File[]) {
    if (files.length === 0) return;
    const accepted = files.filter((file) => !problemWith(file));
    const problem = files.map(problemWith).find(Boolean);
    const leftover = accepted.length > 0 ? onPick(accepted) : undefined;
    setRejected(problem ?? leftover);
  }

  return (
    // min-w-0: nama berkas yang panjang dipotong, bukan melebarkan kolom grid
    <div className="min-w-0">
      <Label htmlFor={id} className="mb-2 block">
        {label}
      </Label>
      <Attachment state={dragging ? "dragging" : message ? "error" : children ? "done" : "idle"}>
        {children || (
          <>
            <AttachmentMedia>{message ? <CircleAlert aria-hidden="true" /> : <Upload aria-hidden="true" />}</AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{dragging ? "Lepaskan di sini" : "Pilih atau seret berkas"}</AttachmentTitle>
              <AttachmentDescription id={`${id}-hint`}>
                {typeNames}. Maks. {maxMB} MB
              </AttachmentDescription>
            </AttachmentContent>
          </>
        )}
        <AttachmentInput
          ref={inputRef}
          id={id}
          accept={types.join(",")}
          multiple={multiple}
          required={required && count === 0}
          // Kosong, agar browser tidak menampilkan "No file chosen" saat disorot
          title=""
          aria-invalid={Boolean(message)}
          aria-describedby={`${id}-hint ${id}-error`}
          onDragEnter={() => setDragging(true)}
          onDragLeave={() => setDragging(false)}
          onDrop={() => setDragging(false)}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            // Berkas disimpan di state; input dikosongkan agar berkas yang sama bisa dipilih lagi
            e.target.value = "";
            pick(files);
          }}
        />
        {onRemove && (
          <AttachmentAction
            aria-label={removeLabel}
            onClick={() => {
              setRejected(undefined);
              onRemove();
              // Tombol ini hilang setelah diklik, jadi fokus dipindahkan ke inputnya
              inputRef.current?.focus();
            }}
          >
            <X />
          </AttachmentAction>
        )}
      </Attachment>
      <div id={`${id}-error`} aria-live="polite">
        {message && <FieldError>{message}</FieldError>}
      </div>
    </div>
  );
}

function FileSummary({ file }: { file: File }) {
  const preview = useFilePreview(file);

  return (
    <>
      <AttachmentMedia>
        {file.type.startsWith("image/") ? preview && <img src={preview} alt="" /> : <FileText aria-hidden="true" />}
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>{file.name}</AttachmentTitle>
        <AttachmentDescription>
          {TYPE_LABELS[file.type as FileType]} • {formatFileSize(file.size)}
        </AttachmentDescription>
      </AttachmentContent>
    </>
  );
}
