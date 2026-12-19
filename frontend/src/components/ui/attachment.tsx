import * as React from "react"

import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

/** Disesuaikan untuk Urunan: latar putih seperti input, kuning saat berkas diseret, dan merah saat gagal. */
function Attachment({
  className,
  state = "done",
  ...props
}: React.ComponentProps<"div"> & {
  state?: "idle" | "dragging" | "error" | "done"
}) {
  return (
    <div
      data-slot="attachment"
      data-state={state}
      className={cn(
        "group/attachment relative flex w-full min-w-0 items-center gap-3 rounded-base border-2 border-border bg-secondary-background p-2 text-sm text-foreground font-base transition-colors has-[input]:hover:bg-background has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-black has-[input:focus-visible]:ring-offset-2 data-[state=dragging]:border-dashed data-[state=dragging]:bg-warning data-[state=error]:border-red-700 data-[state=idle]:border-dashed",
        className,
      )}
      {...props}
    />
  )
}

function AttachmentMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-media"
      className={cn(
        "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-base border-2 border-border bg-main text-main-foreground group-data-[state=error]/attachment:bg-danger *:[img]:size-full *:[img]:object-cover [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  )
}

function AttachmentContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="attachment-content"
      className={cn("min-w-0 flex-1 leading-tight", className)}
      {...props}
    />
  )
}

function AttachmentTitle({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-title"
      className={cn("block truncate font-heading", className)}
      {...props}
    />
  )
}

function AttachmentDescription({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="attachment-description"
      className={cn("mt-1 block text-xs", className)}
      {...props}
    />
  )
}

function AttachmentAction({
  className,
  ...props
}: React.ComponentProps<typeof Button>) {
  return (
    <Button
      data-slot="attachment-action"
      variant="neutral"
      size="icon-xs"
      className={cn("relative z-20 mr-1 shrink-0 hover:bg-danger", className)}
      {...props}
    />
  )
}

/**
 * Input file transparan yang menutupi seluruh lampiran, jadi klik, seret-lepas, fokus keyboard, dan
 * validasi `required` ditangani browser.
 */
const AttachmentInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentPropsWithoutRef<"input">, "type">
>(function AttachmentInput({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="file"
      data-slot="attachment-input"
      className={cn(
        "absolute inset-0 z-10 size-full cursor-pointer opacity-0 file:cursor-pointer",
        className,
      )}
      {...props}
    />
  )
})

export {
  Attachment,
  AttachmentMedia,
  AttachmentContent,
  AttachmentTitle,
  AttachmentDescription,
  AttachmentAction,
  AttachmentInput,
}
