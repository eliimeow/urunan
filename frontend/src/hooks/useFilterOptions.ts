import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import type { FilterOption } from "@/components/common/FilterSelect";

/** Pilihan filter dari backend. `fetchOptions` harus stabil, misalnya fungsi dari api.ts. */
export function useFilterOptions(fetchOptions: () => Promise<FilterOption[]>): FilterOption[] {
  const [options, setOptions] = useState<FilterOption[]>([]);

  useEffect(() => {
    fetchOptions()
      .then(setOptions)
      .catch((err) => toast.add({ type: "error", title: "Gagal", description: getErrorMessage(err, "Gagal memuat pilihan filter.") }));
  }, [fetchOptions]);

  return options;
}
