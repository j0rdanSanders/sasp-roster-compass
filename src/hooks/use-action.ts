import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorMessage } from "@/lib/format";

/**
 * A write to the database: refreshes every list afterwards and reports the outcome as a toast.
 * Data is small and interlinked (one PAR completion touches five lists), so refresh all of it.
 */
export function useAction<V = void>(
  fn: (variables: V) => Promise<unknown>,
  options: { success?: string; onDone?: () => void } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      if (options.success) toast.success(options.success);
      options.onDone?.();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
