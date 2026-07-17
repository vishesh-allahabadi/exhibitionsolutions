import type { LeadStage } from '@prisma/client';

export const leadStages = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'FOLLOW_UP',
  'CLOSED_WON',
  'CLOSED_LOST'
] as const satisfies readonly LeadStage[];

const leadStageSet = new Set<string>(leadStages);

export function parseLeadStage(value: string): LeadStage | null {
  return leadStageSet.has(value) ? value as LeadStage : null;
}
