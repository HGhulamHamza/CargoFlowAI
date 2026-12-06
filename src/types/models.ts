export type TransportMode = 'ocean_fcl' | 'ocean_lcl' | 'air' | 'road';

export type ShipmentStatus =
  | 'draft'
  | 'booked'
  | 'in_transit'
  | 'at_port'
  | 'customs_hold'
  | 'attention_required'
  | 'delivered';

export type DocumentCategory =
  | 'commercial_invoice'
  | 'packing_list'
  | 'bill_of_lading'
  | 'air_waybill'
  | 'other';

export type DocumentProcessingStatus =
  | 'queued'
  | 'processing'
  | 'analyzed'
  | 'attention_needed';

export type DocumentReviewStatus =
  | 'pending_review'
  | 'verified'
  | 'mismatch_flagged'
  | 'rejected';

export type ExceptionSeverity = 'critical' | 'high' | 'medium' | 'low';

export type ExceptionStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_on_partner'
  | 'resolved';

export type ExceptionType =
  | 'missing_document'
  | 'quantity_mismatch'
  | 'reference_mismatch'
  | 'weight_discrepancy'
  | 'customs_data_mismatch'
  | 'other';

export type UserRole =
  | 'operations_manager'
  | 'senior_coordinator'
  | 'customs_specialist'
  | 'documentation_specialist'
  | 'account_coordinator';

export type TeamMemberStatus = 'active' | 'invited';

export interface CompanyProfile {
  id: string;
  name: string;
  scacCode: string;
  iataCode: string;
  headquarters: string;
  defaultCurrency: string;
  timezone: string;
  primaryContactEmail: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  region: string;
  phone: string;
  emailSignature: string;
  avatarColor: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  region: string;
  status: TeamMemberStatus;
  lastActiveAt: string;
  avatarColor: string;
}

export interface ShipmentDocumentChecklistItem {
  category: DocumentCategory;
  label: string;
  required: boolean;
  status: 'uploaded' | 'missing' | 'flagged';
  documentId?: string;
}

export interface ShipmentMilestone {
  id: string;
  title: string;
  location: string;
  timestamp: string;
  completed: boolean;
}

export interface Shipment {
  id: string;
  reference: string;
  houseBillNumber: string;
  customer: string;
  customerContact: string;
  customerEmail: string;
  shipper: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  transportMode: TransportMode;
  carrier: string;
  vesselOrFlight: string;
  incoterms: string;
  etd: string;
  eta: string;
  status: ShipmentStatus;
  grossWeightKg: number;
  volumeCbm: number;
  packageCount: number;
  assignedCoordinatorId: string;
  documentChecklist: ShipmentDocumentChecklistItem[];
  milestones: ShipmentMilestone[];
  notes: string;
  lastUpdated: string;
}

export interface ShippingDocument {
  id: string;
  fileName: string;
  category: DocumentCategory;
  shipmentId: string;
  shipmentReference: string;
  uploadedBy: string;
  uploadedAt: string;
  fileSizeBytes: number;
  mimeType: string;
  processingStatus: DocumentProcessingStatus;
  reviewStatus: DocumentReviewStatus;
  documentNumber: string;
  summaryNote: string;
  isSimulatedUpload?: boolean;
}

export interface ExceptionEvidenceItem {
  id: string;
  fieldLabel: string;
  sourceALabel: string;
  sourceAValue: string;
  sourceBLabel: string;
  sourceBValue: string;
  note: string;
}

export interface ExceptionActivityItem {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
  detail?: string;
}

export interface CommunicationDraft {
  recipientName: string;
  recipientEmail: string;
  subject: string;
  body: string;
  sentAt?: string;
}

export interface ShipmentException {
  id: string;
  reference: string;
  shipmentId: string;
  shipmentReference: string;
  customer: string;
  type: ExceptionType;
  title: string;
  severity: ExceptionSeverity;
  status: ExceptionStatus;
  description: string;
  evidenceSummary: string;
  aiConfidenceNote: string;
  evidenceItems: ExceptionEvidenceItem[];
  assignedToId: string | null;
  createdAt: string;
  dueDate: string;
  resolvedAt?: string;
  resolutionNote?: string;
  communicationDraft: CommunicationDraft;
  activityHistory: ExceptionActivityItem[];
}

export interface ActivityEvent {
  id: string;
  shipmentId: string;
  shipmentReference: string;
  actor: string;
  category: 'shipment' | 'document' | 'exception' | 'communication';
  message: string;
  timestamp: string;
}

export interface ShipmentActivityPoint {
  date: string;
  activeShipments: number;
  exceptionsOpened: number;
  exceptionsResolved: number;
}

export interface NotificationPreferences {
  criticalExceptionAlerts: boolean;
  missingDocumentAlerts: boolean;
  slaDueSoonAlerts: boolean;
  dailyOperationsDigest: boolean;
  partnerReplyNotifications: boolean;
}

export interface DocumentProcessingPreferences {
  autoCrossCheckOnUpload: boolean;
  weightTolerancePercent: number;
  quantityVarianceAllowed: boolean;
  requireCommercialInvoiceOcean: boolean;
  requirePackingListAllModes: boolean;
}

export interface WorkspaceSettings {
  company: CompanyProfile;
  userProfile: User;
  notifications: NotificationPreferences;
  documentProcessing: DocumentProcessingPreferences;
  defaultExceptionSlaHours: number;
  dateFormat: 'YYYY-MM-DD' | 'MMM D, YYYY' | 'DD/MM/YYYY';
}

export interface CreateShipmentInput {
  reference: string;
  customer: string;
  customerContact: string;
  customerEmail: string;
  shipper: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  transportMode: TransportMode;
  carrier: string;
  incoterms: string;
  etd: string;
  eta: string;
  grossWeightKg: number;
  volumeCbm: number;
  packageCount: number;
  assignedCoordinatorId: string;
  notes?: string;
}

export interface UploadDocumentInput {
  shipmentId: string;
  category: DocumentCategory;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  documentNumber?: string;
  summaryNote?: string;
}

export interface InviteTeamMemberInput {
  name: string;
  email: string;
  role: UserRole;
  region: string;
}
