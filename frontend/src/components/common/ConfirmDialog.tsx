"use client";

import { useEffect, useRef, useState } from "react";
import { Field } from "@/components/common/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {options && (
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{options.title}</AlertDialogTitle>
            <AlertDialogDescription>{options.description}</AlertDialogDescription>
          </AlertDialogHeader>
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
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              className={options.destructive ? "bg-danger" : undefined}
              onClick={() => settle(text.trim())}
            >
              {options.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
