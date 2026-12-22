import { useEffect, useState } from 'react';

import { t } from '@/shared/i18n';

import type { StoryAudienceChoice } from '../audience/audience';
import { joinableCampaigns } from './campaign';
import { useCampaigns } from './useCampaigns';

export const NO_CAMPAIGN = 'none';

/**
 * The composer's «ضمن حملة» (E1): which of the business's campaigns (not
 * paused, completed or archived, E3) the story goes into; opened from a campaign, that one. Picking
 * one whose campaign has an audience starts the story with it, unless an
 * audience was chosen already (it can still be changed for this story).
 */
export function useCampaignStory({
  enabled,
  initialId,
  audience,
  setAudience,
}: {
  enabled: boolean;
  initialId?: string;
  audience: StoryAudienceChoice;
  setAudience: (choice: StoryAudienceChoice) => void;
}) {
  const campaigns = useCampaigns(enabled);
  const open = joinableCampaigns(campaigns.data ?? []);
  const [campaignId, setCampaignId] = useState<string | null>(initialId ?? null);
  const [applied, setApplied] = useState(!initialId);

  const startWith = (id: string | null) => {
    const campaign = open.find((c) => c.id === id);
    if (campaign?.audience && audience.mode === 'EVERYONE') setAudience(campaign.audience);
  };

  // Opened from a campaign: its audience, once the campaigns are here
  useEffect(() => {
    if (applied || !campaigns.data) return;
    setApplied(true);
    startWith(initialId ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied, campaigns.data]);

  const chosen = enabled ? (open.find((c) => c.id === campaignId) ?? null) : null;
  return {
    // Only once the business has a campaign (or the story came from one)
    offered: enabled && open.length > 0,
    campaignId: chosen?.id ?? null,
    name: chosen?.name ?? null,
    options: [
      { value: NO_CAMPAIGN, label: t('storyCampaigns.none') },
      ...open.map((c) => ({ value: c.id, label: c.name })),
    ],
    selectedValue: chosen?.id ?? NO_CAMPAIGN,
    pick: (value: string) => {
      const id = value === NO_CAMPAIGN ? null : value;
      setCampaignId(id);
      startWith(id);
    },
    clear: () => setCampaignId(null),
  };
}
