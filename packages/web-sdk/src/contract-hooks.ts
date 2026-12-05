import { type QueryKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export function createContractHooks() {
  return {
    useContractQuery: <TData>(opts: {
      queryKey: QueryKey;
      queryFn: () => Promise<TData>;
      enabled?: boolean;
    }) =>
      useQuery({
        queryKey: opts.queryKey,
        queryFn: opts.queryFn,
        ...(opts.enabled !== undefined ? { enabled: opts.enabled } : {}),
      }),
    useContractMutation: <TInput, TData>(opts: {
      mutationFn: (input: TInput) => Promise<TData>;
      invalidateKeys?: QueryKey[];
    }) => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: opts.mutationFn,
        onSuccess: () => {
          for (const key of opts.invalidateKeys ?? []) {
            void qc.invalidateQueries({ queryKey: key });
          }
        },
      });
    },
  };
}
