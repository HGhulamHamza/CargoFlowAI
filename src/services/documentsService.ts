import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency, updateMockStore } from '@/services/mockStore';
import type {
  DocumentProcessingStatus,
  DocumentReviewStatus,
  ShippingDocument,
  UploadDocumentInput,
} from '@/types';

export const documentsService = {
  async list(): Promise<ShippingDocument[]> {
    if (!env.useMockData) {
      return apiRequest<ShippingDocument[]>('/documents');
    }
    await simulateLatency(100);
    const db = readMockStore();
    return [...db.documents].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
    );
  },

  async upload(input: UploadDocumentInput, actorName: string): Promise<ShippingDocument> {
    if (!env.useMockData) {
      return apiRequest<ShippingDocument>('/documents', {
        method: 'POST',
        body: input,
      });
    }

    await simulateLatency(250);
    const now = new Date().toISOString();
    let createdDoc: ShippingDocument | undefined;

    updateMockStore((db) => {
      const shipment = db.shipments.find((s) => s.id === input.shipmentId);
      if (!shipment) throw new Error('Associated shipment not found.');

      createdDoc = {
        id: `doc-${Date.now()}`,
        fileName: input.fileName,
        category: input.category,
        shipmentId: shipment.id,
        shipmentReference: shipment.reference,
        uploadedBy: actorName,
        uploadedAt: now,
        fileSizeBytes: input.fileSizeBytes,
        mimeType: input.mimeType || 'application/pdf',
        processingStatus: 'processing',
        reviewStatus: 'pending_review',
        documentNumber: input.documentNumber?.trim() || `DOC-${String(Date.now()).slice(-5)}`,
        summaryNote:
          input.summaryNote?.trim() ||
          'Uploaded to workspace. Mock verification queued (no live OCR extraction active).',
        isSimulatedUpload: true,
      };

      db.documents.unshift(createdDoc);

      const checklistItem = shipment.documentChecklist.find((item) => item.category === input.category);
      if (checklistItem) {
        checklistItem.status = 'uploaded';
        checklistItem.documentId = createdDoc.id;
      } else {
        shipment.documentChecklist.push({
          category: input.category,
          label: input.category.replace('_', ' '),
          required: false,
          status: 'uploaded',
          documentId: createdDoc.id,
        });
      }
      shipment.lastUpdated = now;

      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: shipment.id,
        shipmentReference: shipment.reference,
        actor: actorName,
        category: 'document',
        message: `Uploaded ${input.fileName} (${input.category.replace('_', ' ')})`,
        timestamp: now,
      });

      return db;
    });

    if (!createdDoc) throw new Error('Failed to create document record.');
    return createdDoc;
  },

  async completeSimulatedProcessing(documentId: string): Promise<ShippingDocument> {
    if (!env.useMockData) {
      return apiRequest<ShippingDocument>(`/documents/${documentId}`);
    }
    await simulateLatency(100);
    let updated: ShippingDocument | undefined;
    updateMockStore((db) => {
      const doc = db.documents.find((d) => d.id === documentId);
      if (!doc) return db;
      doc.processingStatus = 'analyzed';
      doc.summaryNote =
        'Mock validation complete: file metadata recorded and ready for coordinator review.';
      updated = doc;
      return db;
    });
    if (!updated) throw new Error('Document not found');
    return updated;
  },

  async updateStatus(
    documentId: string,
    reviewStatus: DocumentReviewStatus,
    processingStatus: DocumentProcessingStatus | undefined,
    actorName: string,
  ): Promise<ShippingDocument> {
    if (!env.useMockData) {
      return apiRequest<ShippingDocument>(`/documents/${documentId}/review`, {
        method: 'PATCH',
        body: { reviewStatus, processingStatus },
      });
    }
    await simulateLatency(120);
    const now = new Date().toISOString();
    let updated: ShippingDocument | undefined;

    updateMockStore((db) => {
      const doc = db.documents.find((d) => d.id === documentId);
      if (!doc) throw new Error('Document not found');
      doc.reviewStatus = reviewStatus;
      if (processingStatus) {
        doc.processingStatus = processingStatus;
      } else if (reviewStatus === 'verified') {
        doc.processingStatus = 'analyzed';
      } else if (reviewStatus === 'mismatch_flagged' || reviewStatus === 'rejected') {
        doc.processingStatus = 'attention_needed';
      }

      const shipment = db.shipments.find((s) => s.id === doc.shipmentId);
      if (shipment) {
        const checklistItem = shipment.documentChecklist.find((c) => c.documentId === doc.id || c.category === doc.category);
        if (checklistItem) {
          checklistItem.status =
            reviewStatus === 'mismatch_flagged' || reviewStatus === 'rejected' ? 'flagged' : 'uploaded';
        }
        shipment.lastUpdated = now;
      }

      db.activityEvents.unshift({
        id: `evt-${Date.now()}`,
        shipmentId: doc.shipmentId,
        shipmentReference: doc.shipmentReference,
        actor: actorName,
        category: 'document',
        message: `Marked ${doc.fileName} as ${reviewStatus.replace('_', ' ')}`,
        timestamp: now,
      });

      updated = doc;
      return db;
    });

    if (!updated) throw new Error('Document not found');
    return updated;
  },
};
