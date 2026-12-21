import type { ComponentProps } from 'react';

import HomeBar from '@/shared/components/home-bar/HomeBar';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import BusinessHub, { type BusinessHubProps } from './BusinessHub';
import { BUSINESS_HUB_FLAG } from './hubItems';

type Props = Omit<ComponentProps<typeof HomeBar>, 'centre' | 'businessHub'> & {
  hub: BusinessHubProps;
};

/**
 * The company and office homes' bar. With `business-hub` on, «مركز العمل»
 * sits in its middle; off, unknown or loading, the middle stays empty and
 * the bar is exactly the shared one.
 */
export default function BusinessHomeBar({ hub, ...bar }: Props) {
  const on = useFeatureFlag(BUSINESS_HUB_FLAG);
  return (
    <HomeBar
      {...bar}
      businessHub={on}
      centre={on ? (pillOpen: boolean) => <BusinessHub {...hub} pillOpen={pillOpen} /> : undefined}
    />
  );
}
