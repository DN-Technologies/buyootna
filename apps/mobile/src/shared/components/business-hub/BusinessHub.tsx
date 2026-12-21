import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { View } from 'react-native';

import { usePulseState } from '@/shared/components/pulse/usePulse';

import BusinessHubButton from './BusinessHubButton';
import BusinessHubPanel from './BusinessHubPanel';
import { type AdBalance, type BusinessType, hubNeeds, needsCount } from './hubItems';
import HubNeeds from './HubNeeds';
import HubShortcuts from './HubShortcuts';
import HubToday from './HubToday';
import { storyViewsNumber } from './storyViews';
import type { HubNumber } from './types';
import { useHubShortcuts } from './useHubShortcuts';

export interface BusinessHubProps {
  type: BusinessType;
  // The home's own figures for «اليوم» (it loads them anyway)
  numbers: HubNumber[];
  // An office's ads left, from its home: corrects «رصيد الإعلانات»
  adBalance?: AdBalance;
}

interface Props extends BusinessHubProps {
  // The pill is open: the panel isn't, and never opens with it
  pillOpen: boolean;
}

/**
 * «مركز العمل»: the bar's middle button and its panel. Everything comes from
 * what the home already loads: the pill's pulse and the home's own figures;
 * nothing is asked of the API here.
 */
export default function BusinessHub({ type, numbers, adBalance, pillOpen }: Props) {
  const router = useRouter();
  const pulse = usePulseState();
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(0);
  const buttonRef = useRef<View>(null);
  const shortcuts = useHubShortcuts(type, () => setOpen(false));
  const storyViews = storyViewsNumber(pulse);

  // The pill opened (a tap that was on its way): it wins
  useEffect(() => {
    if (pillOpen) setOpen(false);
  }, [pillOpen]);

  const balancePending = type === 'OFFICE' && adBalance?.status === 'loading';
  const balanceFailed = type === 'OFFICE' && adBalance?.status === 'error';
  const status =
    pulse.status === 'error' || balanceFailed
      ? 'error'
      : pulse.status === 'ready' && !balancePending
        ? 'ready'
        : 'loading';
  const needs = status === 'ready' ? hubNeeds(pulse.items, adBalance) : [];
  const count = status === 'ready' ? needsCount(needs) : null;

  // Where the panel opens: just under the button
  const measure = () =>
    buttonRef.current?.measureInWindow?.((_x, y, _w, h) => setTop(y + h + 8));
  const show = () => {
    if (pillOpen) return;
    measure();
    setOpen(true);
  };
  const retry = () => {
    if (pulse.status === 'error') pulse.reload();
    if (balanceFailed) adBalance?.retry?.();
  };

  return (
    <>
      <BusinessHubButton ref={buttonRef} count={count} onPress={show} onLayout={measure} />
      <BusinessHubPanel visible={open && !pillOpen} top={top} onClose={() => setOpen(false)}>
        <HubNeeds
          type={type}
          status={status}
          needs={needs}
          onRetry={retry}
          onOpen={(view) => {
            setOpen(false);
            router.push(view.href);
          }}
        />
        <HubToday numbers={[...numbers, storyViews]} />
        <HubShortcuts shortcuts={shortcuts} />
      </BusinessHubPanel>
    </>
  );
}
