import type {
  DocumentCategory,
  DocumentProcessingStatus,
  DocumentReviewStatus,
  ExceptionSeverity,
  ExceptionStatus,
  ExceptionType,
  ShipmentStatus,
  TransportMode,
  UserRole,
} from '@/types';

export const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  ocean_fcl: 'Ocean FCL',
  ocean_lcl: 'Ocean LCL',
  air: 'Air Freight',
  road: 'Road Freight',
};

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  draft: 'Draft',
  booked: 'Booked',
  in_transit: 'In Transit',
  at_port: 'At Port',
  customs_hold: 'Customs Hold',
  attention_required: 'Attention Required',
  delivered: 'Delivered',
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  commercial_invoice: 'Commercial Invoice',
  packing_list: 'Packing List',
  bill_of_lading: 'Bill of Lading',
  air_waybill: 'Air Waybill',
  other: 'Other',
};

export const DOCUMENT_PROCESSING_LABELS: Record<DocumentProcessingStatus, string> = {
  queued: 'Queued',
  processing: 'Simulating Check',
  analyzed: 'Checked (Demo)',
  attention_needed: 'Attention Needed',
};

export const DOCUMENT_REVIEW_LABELS: Record<DocumentReviewStatus, string> = {
  pending_review: 'Pending Review',
  verified: 'Verified',
  mismatch_flagged: 'Mismatch Flagged',
  rejected: 'Rejected',
};

export const EXCEPTION_SEVERITY_LABELS: Record<ExceptionSeverity, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const EXCEPTION_STATUS_LABELS: Record<ExceptionStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  waiting_on_partner: 'Waiting on Partner',
  resolved: 'Resolved',
};

export const EXCEPTION_TYPE_LABELS: Record<ExceptionType, string> = {
  missing_document: 'Missing Document',
  quantity_mismatch: 'Quantity Mismatch',
  reference_mismatch: 'Reference Mismatch',
  weight_discrepancy: 'Weight Discrepancy',
  customs_data_mismatch: 'Customs Data Mismatch',
  other: 'Other Exception',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  operations_manager: 'Operations Manager',
  senior_coordinator: 'Senior Freight Coordinator',
  customs_specialist: 'Customs & Compliance Specialist',
  documentation_specialist: 'Documentation Specialist',
  account_coordinator: 'Account Coordinator',
};
