import { useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileUp, Info, Paperclip } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { documentsService } from '@/services/documentsService';
import { shipmentsService } from '@/services/shipmentsService';
import type { DocumentCategory, Shipment } from '@/types';
import { formatFileSize } from '@/utils/formatters';
import { DOCUMENT_CATEGORY_LABELS } from '@/utils/labels';

const uploadSchema = z.object({
  shipmentId: z.string().min(1, 'Select an associated shipment'),
  category: z.enum([
    'commercial_invoice',
    'packing_list',
    'bill_of_lading',
    'air_waybill',
    'other',
  ]),
  documentNumber: z.string().optional(),
  summaryNote: z.string().optional(),
});

type UploadFormValues = z.infer<typeof uploadSchema>;

export interface UploadDocumentModalProps {
  open: boolean;
  onClose: () => void;
  defaultShipmentId?: string;
}

function UploadDocumentForm({
  shipments,
  defaultShipmentId,
  onClose,
}: {
  shipments: Shipment[];
  defaultShipmentId?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    type: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      shipmentId: defaultShipmentId ?? shipments[0]?.id ?? '',
      category: 'commercial_invoice',
      documentNumber: '',
      summaryNote: '',
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setFileError('File exceeds 25 MB limit.');
      return;
    }
    setFileError(null);
    setSelectedFile({
      name: file.name,
      size: file.size,
      type: file.type || 'application/pdf',
    });
  };

  const handleUseSampleFile = () => {
    setFileError(null);
    setSelectedFile({
      name: `CI_Sample_${new Date().toISOString().slice(0, 10)}.pdf`,
      size: 364_200,
      type: 'application/pdf',
    });
  };

  const mutation = useMutation({
    mutationFn: async (values: UploadFormValues) => {
      if (!selectedFile) {
        throw new Error('Select a file or attach a sample document to continue.');
      }
      return documentsService.upload(
        {
          shipmentId: values.shipmentId,
          category: values.category,
          fileName: selectedFile.name,
          fileSizeBytes: selectedFile.size,
          mimeType: selectedFile.type,
          documentNumber: values.documentNumber,
          summaryNote: values.summaryNote,
        },
        user?.name ?? 'Operations Coordinator',
      );
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.documents });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipmentDetail(created.shipmentId) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });

      showToast({
        type: 'info',
        title: 'Document uploaded (mock processing)',
        description: `${created.fileName} attached to ${created.shipmentReference}.`,
      });

      window.setTimeout(() => {
        documentsService.completeSimulatedProcessing(created.id).then(() => {
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.documents });
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipmentDetail(created.shipmentId) });
        });
      }, 1500);

      onClose();
    },
    onError: (err) => {
      setFileError(err instanceof Error ? err.message : 'Upload failed.');
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        <p>
          Upload enters a simulated validation queue for frontend demonstration. Live OCR and
          automated AI extraction are not enabled in this stage.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label="Associated Shipment"
          required
          placeholder="Select shipment..."
          options={shipments.map((s) => ({
            value: s.id,
            label: `${s.reference} — ${s.customer}`,
          }))}
          error={errors.shipmentId?.message}
          {...register('shipmentId')}
        />
        <Select
          label="Document Category"
          required
          options={(Object.keys(DOCUMENT_CATEGORY_LABELS) as DocumentCategory[]).map((cat) => ({
            value: cat,
            label: DOCUMENT_CATEGORY_LABELS[cat],
          }))}
          error={errors.category?.message}
          {...register('category')}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-slate-700">
          Document File <span className="text-red-500">*</span>
        </label>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-teal-500 hover:bg-teal-50/20">
          <FileUp className="h-6 w-6 text-slate-400" />
          <span className="mt-2 text-xs font-medium text-slate-700">
            {selectedFile ? selectedFile.name : 'Click to choose a PDF, PNG, JPG, or XLSX file'}
          </span>
          <span className="mt-1 text-[11px] text-slate-400">
            {selectedFile ? formatFileSize(selectedFile.size) : 'Max file size 25 MB'}
          </span>
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.xlsx,.csv"
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
        <div className="mt-2 flex items-center justify-between">
          {fileError ? (
            <p className="text-xs text-red-600">{fileError}</p>
          ) : (
            <span className="text-[11px] text-slate-400">Or attach a sample file for testing</span>
          )}
          <button
            type="button"
            onClick={handleUseSampleFile}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
          >
            <Paperclip className="h-3 w-3" />
            Attach sample PDF
          </button>
        </div>
      </div>

      <Input
        label="Document Reference Number"
        placeholder="e.g., CI-2026-8841 or HBL-99412"
        {...register('documentNumber')}
      />

      <Textarea
        label="Coordinator Note"
        rows={2}
        placeholder="Optional note for customs or review team..."
        {...register('summaryNote')}
      />

      <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          Upload Document
        </Button>
      </div>
    </form>
  );
}

export function UploadDocumentModal({
  open,
  onClose,
  defaultShipmentId,
}: UploadDocumentModalProps) {
  const { data: shipments = [] } = useQuery({
    queryKey: QUERY_KEYS.shipments,
    queryFn: shipmentsService.list,
    enabled: open,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload Shipping Document"
      description="Attach a trade or transport document to a shipment record."
      size="md"
    >
      {open && (
        <UploadDocumentForm
          key={`${defaultShipmentId ?? 'none'}-${shipments.length}`}
          shipments={shipments}
          defaultShipmentId={defaultShipmentId}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
