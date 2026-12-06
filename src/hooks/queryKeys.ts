export const QUERY_KEYS = {
  dashboard: ['dashboard'] as const,
  shipments: ['shipments'] as const,
  shipmentDetail: (id: string) => ['shipments', id] as const,
  documents: ['documents'] as const,
  exceptions: ['exceptions'] as const,
  team: ['team'] as const,
  settings: ['settings'] as const,
} as const;
