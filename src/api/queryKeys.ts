// Central TanStack Query keys so invalidation after mutations stays consistent.
export const queryKeys = {
  locations: ['locations'] as const,
  palletsAll: ['pallets'] as const,
  pallets: (status: string, search: string) => ['pallets', status, search] as const,
  movementsAll: ['movements'] as const,
  movements: (limit: number) => ['movements', limit] as const,
  shuttle: ['shuttle'] as const,
  dashboardAll: ['dashboard'] as const,
  summary: ['dashboard', 'summary'] as const,
  history: (days: number) => ['dashboard', 'history', days] as const,
  users: ['users'] as const,
};
