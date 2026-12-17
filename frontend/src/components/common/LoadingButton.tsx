import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface LoadingButtonProps extends ComponentPropsWithoutRef<typeof Button> {
  loading: boolean;
}

/** Tombol yang menampilkan spinner dan tidak bisa diklik ulang selama memproses. */
export const LoadingButton = forwardRef<HTMLElement, LoadingButtonProps>(function LoadingButton(
  { loading, disabled, children, ...props },
  ref
) {
  return (
    <Button ref={ref} disabled={disabled || loading} {...props}>
      {loading && <Spinner />}
      {children}
    </Button>
  );
});
