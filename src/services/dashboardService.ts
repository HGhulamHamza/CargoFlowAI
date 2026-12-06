import { env } from '@/lib/env';
import { SHIPMENT_ACTIVITY_SERIES } from '@/mocks/data';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency } from '@/services/mockStore';
import type {
  ActivityEvent,
  ExceptionSeverity,
  ShipmentActivityPoint,
  ShipmentException,
} from '@/types';

export interface ExceptionSeverityCount {
  severity: ExceptionSeverity;
  label: string;
  count: number;
  fill: string;
}

export interface DashboardSummary {
  totalActiveShipments: number;
  shipmentsRequiringAttention: number;
  openExceptions: number;
  missingDocuments: number;
  resolvedExceptions: number;
  activitySeries: ShipmentActivityPoint[];
  severityBreakdown: ExceptionSeverityCount[];
  recentActivity: ActivityEvent[];
  recentExceptions: ShipmentException[];
}

export const dashboardService = {
  async getSummary(): Promise<DashboardSummary> {
    if (!env.useMockData) {
      return apiRequest<DashboardSummary>('/dashboard/summary');
    }

    await simulateLatency(120);
    const db = readMockStore();

    const activeShipments = db.shipments.filter((s) => s.status !== 'delivered');
    const shipmentsRequiringAttention = db.shipments.filter(
      (s) => s.status === 'attention_required' || s.status === 'customs_hold',
    ).length;

    const openExceptionsList = db.exceptions.filter((e) => e.status !== 'resolved');
    const resolvedExceptionsList = db.exceptions.filter((e) => e.status === 'resolved');

    const missingDocuments = db.shipments.reduce((acc, shipment) => {
      const missingCount = shipment.documentChecklist.filter(
        (item) => item.required && item.status === 'missing',
      ).length;
      return acc + missingCount;
    }, 0);

    const severityMeta: Array<{ severity: ExceptionSeverity; label: string; fill: string }> = [
      { severity: 'critical', label: 'Critical', fill: '#dc2626' },
      { severity: 'high', label: 'High', fill: '#ea580c' },
      { severity: 'medium', label: 'Medium', fill: '#d97706' },
      { severity: 'low', label: 'Low', fill: '#64748b' },
    ];

    const severityBreakdown = severityMeta.map((item) => ({
      ...item,
      count: openExceptionsList.filter((e) => e.severity === item.severity).length,
    }));

    const recentExceptions = [...openExceptionsList]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    const recentActivity = [...db.activityEvents]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);

    return {
      totalActiveShipments: activeShipments.length,
      shipmentsRequiringAttention,
      openExceptions: openExceptionsList.length,
      missingDocuments,
      resolvedExceptions: resolvedExceptionsList.length,
      activitySeries: SHIPMENT_ACTIVITY_SERIES,
      severityBreakdown,
      recentActivity,
      recentExceptions,
    };
  },
};
