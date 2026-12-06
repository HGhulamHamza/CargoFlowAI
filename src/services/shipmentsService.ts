import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency, updateMockStore } from '@/services/mockStore';
import type {
  ActivityEvent,
  CreateShipmentInput,
  Shipment,
  ShipmentDocumentChecklistItem,
  ShipmentException,
  ShipmentStatus,
  ShippingDocument,
} from '@/types';

export interface ShipmentWithRelations {
  shipment: Shipment;
  documents: ShippingDocument[];
  exceptions: ShipmentException[];
  activity: ActivityEvent[];
}

function buildDefaultChecklist(mode: CreateShipmentInput['transportMode']): ShipmentDocumentChecklistItem[] {
  const items: ShipmentDocumentChecklistItem[] = [
    { category: 'commercial_invoice', label: 'Commercial Invoice', required: true, status: 'missing' },
    { category: 'packing_list', label: 'Packing List', required: true, status: 'missing' },
  ];

  if (mode === 'air') {
    items.push({ category: 'air_waybill', label: 'Air Waybill', required: true, status: 'missing' });
  } else if (mode === 'ocean_fcl' || mode === 'ocean_lcl') {
    items.push({ category: 'bill_of_lading', label: 'Bill of Lading', required: true, status: 'missing' });
  } else {
    items.push({ category: 'other', label: 'CMR Consignment Note', required: false, status: 'missing' });
  }

  return items;
}

export const shipmentsService = {
  async list(): Promise<Shipment[]> {
    if (!env.useMockData) {
      return apiRequest<Shipment[]>('/shipments');
    }
    await simulateLatency(100);
    const db = readMockStore();
    return [...db.shipments].sort(
      (a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(),
    );
  },

  async getById(shipmentId: string): Promise<ShipmentWithRelations | null> {
    if (!env.useMockData) {
      return apiRequest<ShipmentWithRelations | null>(`/shipments/${shipmentId}`);
    }
    await simulateLatency(100);
    const db = readMockStore();
    const shipment = db.shipments.find(
      (s) => s.id === shipmentId || s.reference.toLowerCase() === shipmentId.toLowerCase(),
    );
    if (!shipment) return null;

    const documents = db.documents.filter((d) => d.shipmentId === shipment.id);
    const exceptions = db.exceptions.filter((e) => e.shipmentId === shipment.id);
    const activity = db.activityEvents
      .filter((a) => a.shipmentId === shipment.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return { shipment, documents, exceptions, activity };
  },

  async create(input: CreateShipmentInput, actorName: string): Promise<Shipment> {
    if (!env.useMockData) {
      return apiRequest<Shipment>('/shipments', { method: 'POST', body: input });
    }
    await simulateLatency(180);
    const now = new Date().toISOString();
    const numericSuffix = input.reference.replace(/\D/g, '').slice(-4) || String(Date.now()).slice(-4);
    const newShipment: Shipment = {
      id: `shp-${Date.now()}`,
      reference: input.reference.trim().toUpperCase(),
      houseBillNumber: `MRDF-HBL-${numericSuffix}`,
      customer: input.customer.trim(),
      customerContact: input.customerContact.trim(),
      customerEmail: input.customerEmail.trim(),
      shipper: input.shipper.trim(),
      origin: input.origin.trim(),
      originCode: input.originCode.trim().toUpperCase(),
      destination: input.destination.trim(),
      destinationCode: input.destinationCode.trim().toUpperCase(),
      transportMode: input.transportMode,
      carrier: input.carrier.trim(),
      vesselOrFlight: 'TBD Carrier Assignment',
      incoterms: input.incoterms.trim().toUpperCase(),
      etd: input.etd,
      eta: input.eta,
      status: 'booked',
      grossWeightKg: input.grossWeightKg,
      volumeCbm: input.volumeCbm,
      packageCount: input.packageCount,
      assignedCoordinatorId: input.assignedCoordinatorId,
      documentChecklist: buildDefaultChecklist(input.transportMode),
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: 'Booking Created',
          location: input.origin.trim(),
          timestamp: now,
          completed: true,
        },
      ],
      notes: input.notes?.trim() || '',
      lastUpdated: now,
    };

    updateMockStore((db) => {
      db.shipments.unshift(newShipment);
      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: newShipment.id,
        shipmentReference: newShipment.reference,
        actor: actorName,
        category: 'shipment',
        message: `Created shipment ${newShipment.reference} (${newShipment.originCode} → ${newShipment.destinationCode})`,
        timestamp: now,
      });
      return db;
    });

    return newShipment;
  },

  async updateStatus(shipmentId: string, status: ShipmentStatus, actorName: string): Promise<Shipment> {
    if (!env.useMockData) {
      return apiRequest<Shipment>(`/shipments/${shipmentId}/status`, {
        method: 'PATCH',
        body: { status },
      });
    }
    await simulateLatency(120);
    const now = new Date().toISOString();
    let updated: Shipment | undefined;

    updateMockStore((db) => {
      const target = db.shipments.find((s) => s.id === shipmentId);
      if (!target) throw new Error('Shipment not found');
      target.status = status;
      target.lastUpdated = now;
      updated = target;

      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: target.id,
        shipmentReference: target.reference,
        actor: actorName,
        category: 'shipment',
        message: `Updated shipment status to ${status.replace('_', ' ')}`,
        timestamp: now,
      });
      return db;
    });

    if (!updated) throw new Error('Shipment not found');
    return updated;
  },
};
