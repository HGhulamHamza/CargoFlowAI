import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency, updateMockStore } from '@/services/mockStore';
import type { CommunicationDraft, ExceptionStatus, ShipmentException } from '@/types';

export const exceptionsService = {
  async list(): Promise<ShipmentException[]> {
    if (!env.useMockData) {
      return apiRequest<ShipmentException[]>('/exceptions');
    }
    await simulateLatency(100);
    const db = readMockStore();
    return [...db.exceptions].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  async assign(
    exceptionId: string,
    assigneeId: string | null,
    actorName: string,
  ): Promise<ShipmentException> {
    if (!env.useMockData) {
      return apiRequest<ShipmentException>(`/exceptions/${exceptionId}/assign`, {
        method: 'PATCH',
        body: { assignedToId: assigneeId },
      });
    }
    await simulateLatency(120);
    const now = new Date().toISOString();
    let updated: ShipmentException | undefined;

    updateMockStore((db) => {
      const exc = db.exceptions.find((e) => e.id === exceptionId);
      if (!exc) throw new Error('Exception not found');
      const assignee = assigneeId ? db.teamMembers.find((m) => m.id === assigneeId) : null;
      exc.assignedToId = assigneeId;
      exc.activityHistory.unshift({
        id: `act-${Date.now()}`,
        actor: actorName,
        action: assignee ? `Assigned to ${assignee.name}` : 'Unassigned exception',
        timestamp: now,
      });

      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: exc.shipmentId,
        shipmentReference: exc.shipmentReference,
        actor: actorName,
        category: 'exception',
        message: assignee
          ? `Assigned ${exc.reference} to ${assignee.name}`
          : `Unassigned ${exc.reference}`,
        timestamp: now,
      });

      updated = exc;
      return db;
    });

    if (!updated) throw new Error('Exception not found');
    return updated;
  },

  async updateStatus(
    exceptionId: string,
    status: ExceptionStatus,
    note: string | undefined,
    actorName: string,
  ): Promise<ShipmentException> {
    if (!env.useMockData) {
      return apiRequest<ShipmentException>(`/exceptions/${exceptionId}/status`, {
        method: 'PATCH',
        body: { status, note },
      });
    }
    await simulateLatency(120);
    const now = new Date().toISOString();
    let updated: ShipmentException | undefined;

    updateMockStore((db) => {
      const exc = db.exceptions.find((e) => e.id === exceptionId);
      if (!exc) throw new Error('Exception not found');

      const wasResolved = exc.status === 'resolved';
      exc.status = status;

      if (status === 'resolved') {
        exc.resolvedAt = now;
        exc.resolutionNote = note?.trim() || exc.resolutionNote || 'Resolved by operations team.';
      } else if (wasResolved) {
        exc.resolvedAt = undefined;
      }

      const actionLabel =
        status === 'resolved'
          ? 'Resolved exception'
          : wasResolved
            ? 'Reopened exception'
            : `Updated status to ${status.replace('_', ' ')}`;

      exc.activityHistory.unshift({
        id: `act-${Date.now()}`,
        actor: actorName,
        action: actionLabel,
        timestamp: now,
        detail: note?.trim() || undefined,
      });

      const shipment = db.shipments.find((s) => s.id === exc.shipmentId);
      if (shipment) {
        shipment.lastUpdated = now;
        const remainingOpen = db.exceptions.filter(
          (item) => item.shipmentId === shipment.id && item.status !== 'resolved',
        ).length;
        if (remainingOpen === 0 && shipment.status === 'attention_required') {
          shipment.status = 'in_transit';
        }
      }

      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: exc.shipmentId,
        shipmentReference: exc.shipmentReference,
        actor: actorName,
        category: 'exception',
        message: `${actionLabel} (${exc.reference})`,
        timestamp: now,
      });

      updated = exc;
      return db;
    });

    if (!updated) throw new Error('Exception not found');
    return updated;
  },

  async saveCommunicationDraft(
    exceptionId: string,
    draft: CommunicationDraft,
    markAsSent: boolean,
    actorName: string,
  ): Promise<ShipmentException> {
    if (!env.useMockData) {
      return apiRequest<ShipmentException>(`/exceptions/${exceptionId}/communication`, {
        method: 'POST',
        body: { draft, markAsSent },
      });
    }
    await simulateLatency(120);
    const now = new Date().toISOString();
    let updated: ShipmentException | undefined;

    updateMockStore((db) => {
      const exc = db.exceptions.find((e) => e.id === exceptionId);
      if (!exc) throw new Error('Exception not found');

      exc.communicationDraft = {
        ...draft,
        sentAt: markAsSent ? now : draft.sentAt,
      };

      if (markAsSent) {
        if (exc.status === 'open') {
          exc.status = 'waiting_on_partner';
        }
        exc.activityHistory.unshift({
          id: `act-${Date.now()}`,
          actor: actorName,
          action: `Logged partner/customer communication to ${draft.recipientEmail}`,
          timestamp: now,
          detail: draft.subject,
        });
        db.activityEvents.unshift({
          id: `evt-${Date.now()}`,
          shipmentId: exc.shipmentId,
          shipmentReference: exc.shipmentReference,
          actor: actorName,
          category: 'communication',
          message: `Logged outreach for ${exc.reference} to ${draft.recipientName}`,
          timestamp: now,
        });
      }

      updated = exc;
      return db;
    });

    if (!updated) throw new Error('Exception not found');
    return updated;
  },
};
