import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { LinkTarget } from "@/types";

interface ManagedLinkProps {
  label: string;
  target: LinkTarget;
  href: string;
  className?: string;
}

/** Tautan yang teks dan tujuannya diatur admin; URL luar dibuka di tab baru. */
export function ManagedLink({ label, target, href, className }: ManagedLinkProps) {
  if (target === "external") {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {label}
        <ExternalLink aria-hidden="true" className="inline size-4" />
        <span className="sr-only">(membuka tab baru)</span>
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {label}
    </Link>
  );
}
