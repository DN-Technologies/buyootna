import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text, TouchableOpacity } from 'react-native';

import apiClient from '@/shared/api/api';
import { plansService, type PublishOption } from '@/shared/api/plans.service';
import { showAlert } from '@/shared/utils/alert';
import { presentSheet } from '@/shared/utils/presentSheet';

import { type DraftToPublish, useDraftPublish } from '../useDraftPublish';

jest.mock('@/shared/api/api', () => ({
  __esModule: true,
  default: { patch: jest.fn() },
}));
jest.mock('@/shared/api/plans.service', () => ({
  ...jest.requireActual('@/shared/api/plans.service'),
  plansService: { getPublishOptions: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

// The sheets: the picker lists its packages, each one a button; the quota
// sheet shows its title
jest.mock('@/shared/components/add-listing/PlanSlotPickerSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockPicker(
    props: {
      options: { slotId: string; title: string }[];
      onSelectSlot: (id: string) => void;
    },
    _ref: unknown,
  ) {
    return props.options.map((o) => (
      <RN.TouchableOpacity
        key={o.slotId}
        testID={`pick-${o.slotId}`}
        onPress={() => props.onSelectSlot(o.slotId)}
      >
        <RN.Text>{o.title}</RN.Text>
      </RN.TouchableOpacity>
    ));
  });
});
jest.mock('@/shared/components/add-listing/QuotaExhaustedSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const RN = jest.requireActual('react-native');
  return forwardRef(function MockQuota(props: { title?: string }, _ref: unknown) {
    return <RN.Text testID="quota-title">{props.title ?? 'no-package'}</RN.Text>;
  });
});

const option = (slotId: string, over: Partial<PublishOption> = {}): PublishOption => ({
  type: 'PLAN_SLOT',
  slotId,
  title: `باقة ${slotId}`,
  subtitle: '',
  planName: slotId,
  color: '#15304D',
  adsRemaining: 1,
  durationDays: 30,
  maxImagesPerAd: 10,
  featuredDays: 0,
  prioritySearch: false,
  ...over,
});

const onPublished = jest.fn();
const patch = apiClient.patch as jest.Mock;
const getOptions = plansService.getPublishOptions as jest.Mock;

function Harness({ draft }: { draft: DraftToPublish }) {
  const { publish, sheets } = useDraftPublish({ onPublished });
  return (
    <>
      <TouchableOpacity testID="publish" onPress={() => void publish(draft)}>
        <Text>نشر</Text>
      </TouchableOpacity>
      {sheets}
    </>
  );
}

const tapPublish = async (draft: DraftToPublish) => {
  await render(<Harness draft={draft} />);
  await act(async () => fireEvent.press(screen.getByTestId('publish')));
};

describe('useDraftPublish («نشر» on a draft)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    patch.mockResolvedValue({});
  });

  it('with one package, publishes from it at once', async () => {
    getOptions.mockResolvedValue({ canPublish: true, options: [option('gold')] });
    await tapPublish({ id: 'd1', images: [] });

    expect(patch).toHaveBeenCalledWith('/properties/d1', {
      isDraft: false,
      planSlotId: 'gold',
    });
    expect(onPublished).toHaveBeenCalled();
    expect(presentSheet).not.toHaveBeenCalled();
  });

  // QA: «لديك أكثر من باقة…» with no way to pick one
  it('with several packages, asks which, then publishes from the chosen one', async () => {
    getOptions.mockResolvedValue({
      canPublish: true,
      options: [option('gold'), option('silver')],
    });
    await tapPublish({ id: 'd1', images: [] });

    expect(patch).not.toHaveBeenCalled();
    expect(presentSheet).toHaveBeenCalledTimes(1);
    await act(async () => fireEvent.press(screen.getByTestId('pick-silver')));

    expect(patch).toHaveBeenCalledWith('/properties/d1', {
      isDraft: false,
      planSlotId: 'silver',
    });
    expect(onPublished).toHaveBeenCalled();
  });

  it('a draft saved with a package publishes from it', async () => {
    await tapPublish({ id: 'd1', planSlotId: 'gold' });
    expect(getOptions).not.toHaveBeenCalled();
    expect(patch).toHaveBeenCalledWith('/properties/d1', { isDraft: false });
  });

  it('with no package, offers the packages', async () => {
    getOptions.mockResolvedValue({ canPublish: false, options: [] });
    await tapPublish({ id: 'd1' });
    expect(patch).not.toHaveBeenCalled();
    expect(presentSheet).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('quota-title').props.children).toBe('no-package');
  });

  it('a «مميز» draft uses only packages with featured ads', async () => {
    getOptions.mockResolvedValue({
      canPublish: true,
      options: [option('basic'), option('gold', { featuredDays: 7 })],
    });
    await tapPublish({ id: 'd1', premium: true });
    expect(patch).toHaveBeenCalledWith('/properties/d1', {
      isDraft: false,
      planSlotId: 'gold',
    });
  });

  it('a «مميز» draft without a featured package says so', async () => {
    getOptions.mockResolvedValue({ canPublish: true, options: [option('basic')] });
    await tapPublish({ id: 'd1', premium: true });
    expect(patch).not.toHaveBeenCalled();
    expect(screen.getByTestId('quota-title').props.children).toBe(
      'ليس لديك باقة تشمل إعلانات مميزة',
    );
  });

  it('only packages that take its photos, or a clear message', async () => {
    getOptions.mockResolvedValue({
      canPublish: true,
      options: [option('small', { maxImagesPerAd: 5 }), option('big', { maxImagesPerAd: 15 })],
    });
    await tapPublish({ id: 'd1', images: Array(8).fill('x') });
    expect(patch).toHaveBeenCalledWith('/properties/d1', {
      isDraft: false,
      planSlotId: 'big',
    });

    jest.clearAllMocks();
    getOptions.mockResolvedValue({
      canPublish: true,
      options: [option('small', { maxImagesPerAd: 5 })],
    });
    await tapPublish({ id: 'd2', images: Array(8).fill('x') });
    expect(patch).not.toHaveBeenCalled();
    expect(showAlert).toHaveBeenCalledWith('عدد الصور أكثر من المسموح', expect.any(String));
  });

  it("shows the server's reason when publishing fails", async () => {
    getOptions.mockResolvedValue({ canPublish: true, options: [option('gold')] });
    patch.mockRejectedValue({ response: { data: { message: 'السعر غير واضح' } } });
    await tapPublish({ id: 'd1' });
    expect(showAlert).toHaveBeenCalledWith('خطأ', 'السعر غير واضح');
    expect(onPublished).not.toHaveBeenCalled();
  });
});
