import { env } from '@/lib/env';
import { apiRequest } from '@/services/apiClient';
import { readMockStore, simulateLatency, updateMockStore } from '@/services/mockStore';
import type { InviteTeamMemberInput, TeamMember } from '@/types';

export interface TeamMemberWithMetrics extends TeamMember {
  assignedOpenExceptions: number;
  assignedShipments: number;
}

const AVATAR_PALETTE = ['#0f766e', '#1e3a8a', '#0369a1', '#334155', '#047857', '#0f172a'];

export const teamService = {
  async list(): Promise<TeamMemberWithMetrics[]> {
    if (!env.useMockData) {
      return apiRequest<TeamMemberWithMetrics[]>('/team');
    }
    await simulateLatency(100);
    const db = readMockStore();

    return db.teamMembers.map((member) => {
      const assignedOpenExceptions = db.exceptions.filter(
        (exc) => exc.assignedToId === member.id && exc.status !== 'resolved',
      ).length;
      const assignedShipments = db.shipments.filter(
        (shp) => shp.assignedCoordinatorId === member.id && shp.status !== 'delivered',
      ).length;

      return {
        ...member,
        assignedOpenExceptions,
        assignedShipments,
      };
    });
  },

  async invite(input: InviteTeamMemberInput): Promise<TeamMember> {
    if (!env.useMockData) {
      return apiRequest<TeamMember>('/team/invite', { method: 'POST', body: input });
    }
    await simulateLatency(180);

    const trimmedEmail = input.email.trim().toLowerCase();
    const db = readMockStore();
    if (db.teamMembers.some((m) => m.email.toLowerCase() === trimmedEmail)) {
      throw new Error('A team member with this email already exists in the workspace.');
    }

    const newMember: TeamMember = {
      id: `usr-${Date.now()}`,
      name: input.name.trim(),
      email: trimmedEmail,
      role: input.role,
      region: input.region.trim(),
      status: 'invited',
      lastActiveAt: new Date().toISOString(),
      avatarColor: AVATAR_PALETTE[db.teamMembers.length % AVATAR_PALETTE.length] ?? '#0f766e',
    };

    updateMockStore((store) => {
      store.teamMembers.push(newMember);
      return store;
    });

    return newMember;
  },
};
