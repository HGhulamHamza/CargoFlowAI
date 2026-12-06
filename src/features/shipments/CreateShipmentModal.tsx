import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { shipmentsService } from '@/services/shipmentsService';
import { teamService } from '@/services/teamService';

const createShipmentSchema = z.object({
  reference: z.string().min(4, 'Reference is required (e.g., SHP-2026-4860)'),
  customer: z.string().min(2, 'Customer name is required'),
  customerContact: z.string().min(2, 'Customer contact is required'),
  customerEmail: z.string().email('Enter a valid contact email'),
  shipper: z.string().min(2, 'Shipper name is required'),
  origin: z.string().min(2, 'Origin city/port is required'),
  originCode: z.string().min(3, 'Use 3–5 character UN/LOCODE or airport code').max(6),
  destination: z.string().min(2, 'Destination city/port is required'),
  destinationCode: z.string().min(3, 'Use 3–5 character UN/LOCODE or airport code').max(6),
  transportMode: z.enum(['ocean_fcl', 'ocean_lcl', 'air', 'road']),
  carrier: z.string().min(2, 'Carrier name is required'),
  incoterms: z.string().min(3, 'Incoterms required (e.g., FOB, CIF)'),
  etd: z.string().min(1, 'ETD date is required'),
  eta: z.string().min(1, 'ETA date is required'),
  grossWeightKg: z.number({ message: 'Enter a valid weight' }).positive('Weight must be greater than 0'),
  volumeCbm: z.number({ message: 'Enter a valid volume' }).positive('Volume must be greater than 0'),
  packageCount: z
    .number({ message: 'Enter a valid count' })
    .int()
    .positive('Package count must be at least 1'),
  assignedCoordinatorId: z.string().min(1, 'Select a coordinator'),
  notes: z.string().optional(),
});

type CreateShipmentFormValues = z.infer<typeof createShipmentSchema>;

export interface CreateShipmentModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateShipmentModal({ open, onClose }: CreateShipmentModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const { data: teamMembers = [] } = useQuery({
    queryKey: QUERY_KEYS.team,
    queryFn: teamService.list,
    enabled: open,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateShipmentFormValues>({
    resolver: zodResolver(createShipmentSchema),
    defaultValues: {
      reference: 'SHP-2026-4860',
      customer: '',
      customerContact: '',
      customerEmail: '',
      shipper: '',
      origin: '',
      originCode: '',
      destination: '',
      destinationCode: '',
      transportMode: 'ocean_fcl',
      carrier: '',
      incoterms: 'FOB',
      etd: '2026-12-10',
      eta: '2026-12-27',
      grossWeightKg: 1000,
      volumeCbm: 10,
      packageCount: 20,
      assignedCoordinatorId: user?.id ?? 'usr-elena',
      notes: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        reference: `SHP-2026-${Math.floor(4860 + (Date.now() % 130))}`,
        customer: '',
        customerContact: '',
        customerEmail: '',
        shipper: '',
        origin: '',
        originCode: '',
        destination: '',
        destinationCode: '',
        transportMode: 'ocean_fcl',
        carrier: '',
        incoterms: 'FOB',
        etd: '2026-12-10',
        eta: '2026-12-27',
        grossWeightKg: 1200,
        volumeCbm: 12.5,
        packageCount: 24,
        assignedCoordinatorId: user?.id ?? 'usr-elena',
        notes: '',
      });
    }
  }, [open, reset, user?.id]);

  const mutation = useMutation({
    mutationFn: (values: CreateShipmentFormValues) =>
      shipmentsService.create(values, user?.name ?? 'Operations Coordinator'),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.shipments });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.team });
      showToast({
        type: 'success',
        title: `Shipment ${created.reference} created`,
        description: `${created.originCode} → ${created.destinationCode} added to workspace.`,
      });
      onClose();
    },
    onError: (err) => {
      showToast({
        type: 'error',
        title: 'Unable to create shipment',
        description: err instanceof Error ? err.message : 'Please check form fields.',
      });
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create New Shipment"
      description="Register a shipment to initialize document checklists and exception monitoring."
      size="lg"
    >
      <form id="create-shipment-form" onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Shipment Reference"
            required
            placeholder="SHP-2026-4860"
            error={errors.reference?.message}
            {...register('reference')}
          />
          <Select
            label="Transport Mode"
            required
            options={[
              { value: 'ocean_fcl', label: 'Ocean FCL' },
              { value: 'ocean_lcl', label: 'Ocean LCL' },
              { value: 'air', label: 'Air Freight' },
              { value: 'road', label: 'Road Freight' },
            ]}
            error={errors.transportMode?.message}
            {...register('transportMode')}
          />
          <Input
            label="Incoterms"
            required
            placeholder="FOB / CIF / DDP"
            error={errors.incoterms?.message}
            {...register('incoterms')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Customer"
            required
            placeholder="e.g., Nordic Precision Robotics"
            error={errors.customer?.message}
            {...register('customer')}
          />
          <Input
            label="Shipper"
            required
            placeholder="e.g., Shenzhen Motion Controls Co."
            error={errors.shipper?.message}
            {...register('shipper')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Customer Contact"
            required
            placeholder="Contact full name"
            error={errors.customerContact?.message}
            {...register('customerContact')}
          />
          <Input
            label="Customer Email"
            type="email"
            required
            placeholder="ops@customer.example"
            error={errors.customerEmail?.message}
            {...register('customerEmail')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <Input
              label="Origin"
              required
              placeholder="Shanghai, CN"
              error={errors.origin?.message}
              {...register('origin')}
            />
          </div>
          <Input
            label="Origin Code"
            required
            placeholder="CNSHA"
            error={errors.originCode?.message}
            {...register('originCode')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <Input
              label="Destination"
              required
              placeholder="Rotterdam, NL"
              error={errors.destination?.message}
              {...register('destination')}
            />
          </div>
          <Input
            label="Dest. Code"
            required
            placeholder="NLRTM"
            error={errors.destinationCode?.message}
            {...register('destinationCode')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <Input
              label="Carrier"
              required
              placeholder="Maersk Line / Lufthansa Cargo"
              error={errors.carrier?.message}
              {...register('carrier')}
            />
          </div>
          <Input label="ETD" type="date" required error={errors.etd?.message} {...register('etd')} />
          <Input label="ETA" type="date" required error={errors.eta?.message} {...register('eta')} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Input
            label="Gross Weight (kg)"
            type="number"
            step="0.1"
            required
            error={errors.grossWeightKg?.message}
            {...register('grossWeightKg', { valueAsNumber: true })}
          />
          <Input
            label="Volume (CBM)"
            type="number"
            step="0.1"
            required
            error={errors.volumeCbm?.message}
            {...register('volumeCbm', { valueAsNumber: true })}
          />
          <Input
            label="Packages"
            type="number"
            required
            error={errors.packageCount?.message}
            {...register('packageCount', { valueAsNumber: true })}
          />
          <Select
            label="Coordinator"
            required
            options={teamMembers.map((m) => ({ value: m.id, label: m.name }))}
            error={errors.assignedCoordinatorId?.message}
            {...register('assignedCoordinatorId')}
          />
        </div>

        <Textarea
          label="Operational Notes"
          rows={2}
          placeholder="Special handling, cutoff deadlines, or customs requirements..."
          {...register('notes')}
        />

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Create Shipment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
