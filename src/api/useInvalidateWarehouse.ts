import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';

/** After a load/unload (or a conflict) refresh everything derived from warehouse state. */
export function useInvalidateWarehouse(): () => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.locations }),
      queryClient.invalidateQueries({ queryKey: queryKeys.palletsAll }),
      queryClient.invalidateQueries({ queryKey: queryKeys.movementsAll }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboardAll }),
    ]);
  }, [queryClient]);
}
