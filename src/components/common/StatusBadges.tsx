import { Plane, Ship, Truck } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type {
  DocumentProcessingStatus,
  DocumentReviewStatus,
  ExceptionSeverity,
  ExceptionStatus,
  ShipmentStatus,
  TransportMode,
} from '@/types';
import {
  DOCUMENT_PROCESSING_LABELS,
  DOCUMENT_REVIEW_LABELS,
  EXCEPTION_SEVERITY_LABELS,
  EXCEPTION_STATUS_LABELS,
  SHIPMENT_STATUS_LABELS,
  TRANSPORT_MODE_LABELS,
} from '@/utils/labels';

const SHIPMENT_TONES: Record<ShipmentStatus, BadgeTone> = {
  draft: 'neutral',
  booked: 'info',
  in_transit: 'teal',
  at_port: 'info',
  customs_hold: 'danger',
  attention_required: 'warning',
  delivered: 'success',
};

export function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  return (
    <Badge tone={SHIPMENT_TONES[status]} dot>
      {SHIPMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TransportModeBadge({ mode }: { mode: TransportMode }) {
  const Icon = mode === 'air' ? Plane : mode === 'road' ? Truck : Ship;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      <Icon className="h-3.5 w-3.5 text-slate-400" />
      {TRANSPORT_MODE_LABELS[mode]}
    </span>
  );
}

const SEVERITY_TONES: Record<ExceptionSeverity, BadgeTone> = {
  critical: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'neutral',
};

export function ExceptionSeverityBadge({ severity }: { severity: ExceptionSeverity }) {
  return (
    <Badge tone={SEVERITY_TONES[severity]} dot>
      {EXCEPTION_SEVERITY_LABELS[severity]}
    </Badge>
  );
}

const EXCEPTION_STATUS_TONES: Record<ExceptionStatus, BadgeTone> = {
  open: 'danger',
  in_progress: 'info',
  waiting_on_partner: 'warning',
  resolved: 'success',
};

export function ExceptionStatusBadge({ status }: { status: ExceptionStatus }) {
  return <Badge tone={EXCEPTION_STATUS_TONES[status]}>{EXCEPTION_STATUS_LABELS[status]}</Badge>;
}

const PROCESSING_TONES: Record<DocumentProcessingStatus, BadgeTone> = {
  queued: 'neutral',
  processing: 'info',
  analyzed: 'teal',
  attention_needed: 'warning',
};

export function DocumentProcessingBadge({ status }: { status: DocumentProcessingStatus }) {
  return <Badge tone={PROCESSING_TONES[status]}>{DOCUMENT_PROCESSING_LABELS[status]}</Badge>;
}

const REVIEW_TONES: Record<DocumentReviewStatus, BadgeTone> = {
  pending_review: 'neutral',
  verified: 'success',
  mismatch_flagged: 'warning',
  rejected: 'danger',
};

export function DocumentReviewBadge({ status }: { status: DocumentReviewStatus }) {
  return (
    <Badge tone={REVIEW_TONES[status]} dot>
      {DOCUMENT_REVIEW_LABELS[status]}
    </Badge>
  );
}
