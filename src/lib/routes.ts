export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  SHIPMENTS: '/shipments',
  SHIPMENT_DETAIL: '/shipments/:shipmentId',
  shipmentDetail: (shipmentId: string) => `/shipments/${shipmentId}`,
  DOCUMENTS: '/documents',
  EXCEPTIONS: '/exceptions',
  TEAM: '/team',
  SETTINGS: '/settings',
} as const;
