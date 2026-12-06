import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { QUERY_KEYS } from '@/hooks/queryKeys';
import { teamService } from '@/services/teamService';
import type { UserRole } from '@/types';
import { USER_ROLE_LABELS } from '@/utils/labels';

const inviteSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid work email address'),
  role: z.enum([
    'operations_manager',
    'senior_coordinator',
    'customs_specialist',
    'documentation_specialist',
    'account_coordinator',
  ]),
  region: z.string().min(2, 'Hub or region is required'),
});

type InviteFormValues = z.infer<typeof inviteSchema>;

export interface InviteMemberModalProps {
  open: boolean;
  onClose: () => void;
}

export function InviteMemberModal({ open, onClose }: InviteMemberModalProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'senior_coordinator',
      region: 'Rotterdam (EU Hub)',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: '',
        email: '',
        role: 'senior_coordinator',
        region: 'Rotterdam (EU Hub)',
      });
    }
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values: InviteFormValues) => teamService.invite(values),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.team });
      showToast({
        type: 'success',
        title: 'Invitation recorded',
        description: `${created.name} (${created.email}) added to workspace.`,
      });
      onClose();
    },
    onError: (err) => {
      showToast({
        type: 'error',
        title: 'Could not invite member',
        description: err instanceof Error ? err.message : 'Please check input details.',
      });
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite Team Member"
      description="Add an operations coordinator or compliance specialist to this workspace."
      size="md"
    >
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4">
        <Input
          label="Full Name"
          required
          placeholder="e.g., Hannah Brooks"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Work Email"
          type="email"
          required
          placeholder="hannah.brooks@meridianfreight.example"
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Role"
            required
            options={(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => ({
              value: role,
              label: USER_ROLE_LABELS[role],
            }))}
            error={errors.role?.message}
            {...register('role')}
          />
          <Input
            label="Hub / Desk"
            required
            placeholder="Chicago (US Midwest)"
            error={errors.region?.message}
            {...register('region')}
          />
        </div>

        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Send Invitation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
