import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  /** Path dari backend, URL penuh, atau pratinjau lokal (blob:). */
  src?: string | null;
  size?: "default" | "sm" | "lg";
  className?: string;
}

/** Foto profil; bila tidak ada atau gagal dimuat, tampil inisial nama. */
export function UserAvatar({ name, src, size = "default", className }: UserAvatarProps) {
  const url = src?.startsWith("blob:") ? src : resolveAssetUrl(src);

  return (
    <Avatar size={size} className={className}>
      {url && <AvatarImage src={url} alt={name} className="object-cover" />}
      <AvatarFallback className={cn("bg-main font-heading", className?.includes("size-") && "text-3xl")}>
        {name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}
