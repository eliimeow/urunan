"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmActions, ConfirmShell } from "@/components/common/ConfirmShell";
import { Field } from "@/components/common/form";
import { AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel: string;
  /** Tombol merah untuk aksi yang sulit dibatalkan. */
  destructive?: boolean;
  /** Tampilkan kolom teks, misalnya alasan penolakan. */
  input?: { label: string; placeholder?: string; maxLength: number };
}

type Resolve = (result: string | null) => void;

let openDialog: ((options: ConfirmOptions, resolve: Resolve) => void) | null = null;

/**
 * Minta konfirmasi pengguna. Hasilnya null bila dibatalkan; bila disetujui berupa
 * isi kolom teks (string kosong bila tidak diisi atau tanpa kolom teks).
 */
export function confirmAction(options: ConfirmOptions): Promise<string | null> {
  return new Promise((resolve) => {
    if (openDialog) openDialog(options, resolve);
    else resolve(null);
  });
}

/** Dipasang sekali di layout; ditampilkan lewat confirmAction(). */
export function ConfirmDialogHost() {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [text, setText] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const resolveRef = useRef<Resolve | null>(null);

  function settle(result: string | null) {
    resolveRef.current?.(result);
    resolveRef.current = null;
  }

  useEffect(() => {
    openDialog = (nextOptions, resolve) => {
      resolveRef.current?.(null);
      resolveRef.current = resolve;
      setOptions(nextOptions);
      setText("");
      setConfirmed(false);
      setOpen(true);
    };
    return () => {
      openDialog = null;
    };
  }, []);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    // Tombol konfirmasi sudah lebih dulu mengirim hasilnya, jadi ini hanya berlaku untuk batal
    if (!nextOpen) settle(null);
  }

  if (!options) return null;

  return (
    <ConfirmShell
      open={open}
      onOpenChange={handleOpenChange}
      tone={options.destructive ? "danger" : "question"}
      confirmed={confirmed}
      title={options.title}
      description={options.description}
    >
      {options.input && (
        <Field label={options.input.label}>
          <Textarea
            rows={3}
            maxLength={options.input.maxLength}
            placeholder={options.input.placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
      )}
      <ConfirmActions>
        <AlertDialogCancel data-choice="no">Batal</AlertDialogCancel>
        <AlertDialogAction
          data-choice="yes"
          className={options.destructive ? "bg-danger" : undefined}
          onClick={() => {
            setConfirmed(true);
            settle(text.trim());
          }}
        >
          {options.confirmLabel}
        </AlertDialogAction>
      </ConfirmActions>
    </ConfirmShell>
  );
}
