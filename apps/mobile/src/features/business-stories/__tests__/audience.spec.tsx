import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import type { ClientList } from '@/shared/api/clientLists.service';
import type { CompanyClient } from '@/shared/api/companyClients.service';
import type { AudiencePreview } from '@/shared/api/storyAudience.service';

import {
  audienceBody,
  audienceLabel,
  forListing,
  isPrivateChoice,
  nothingChosen,
  withMatch,
} from '../audience/audience';
import AudiencePreviewSheet from '../audience/AudiencePreviewSheet';
import AudienceSheet from '../audience/AudienceSheet';

// Business Stories A1 «الجمهور»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <View>{props.children}</View>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    BottomSheetScrollView: ScrollView,
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const list = (id: string, name: string): ClientList => ({
  id,
  name,
  kind: 'CUSTOM',
  color: null,
  memberCount: 3,
  createdAt: '2026-12-08T10:00:00Z',
});
const client = (id: string, name: string, external = false) =>
  ({
    id,
    clientIdentityId: external ? null : `p-${id}`,
    isExternal: external,
    name,
    internalName: null,
    avatarUrl: null,
    phone: null,
    email: null,
  }) as unknown as CompanyClient;

let mockLists: ClientList[] = [];
let mockClients: CompanyClient[] = [];
jest.mock('@/features/company-clients/lists/useClientLists', () => ({
  useClientLists: () => ({ lists: mockLists, suggestions: [], isLoading: false }),
}));
let mockPreview: AudiencePreview | undefined;
const mockPreviewCalls: unknown[] = [];
jest.mock('../audience/useAudiencePreview', () => ({
  useAudiencePreview: (choice: unknown, enabled: boolean) => {
    mockPreviewCalls.push({ choice, enabled });
    return { preview: mockPreview, isLoading: false, isError: false };
  },
}));
// A2: the business's segments, as the API lists them
let mockSegments: { id: string; name: string; count: number }[] = [];
jest.mock('../segments/useSegments', () => ({
  useSegments: () => ({ data: mockSegments }),
}));
jest.mock('@/features/company-clients/hooks/useCompanyClients', () => ({
  useCompanyClients: () => ({ clients: mockClients, isLoading: false }),
}));

describe('audience helpers', () => {
  it('labels the choice for the composer chip', () => {
    expect(audienceLabel({ mode: 'EVERYONE' })).toBe('الجميع');
    expect(audienceLabel({ mode: 'ALL_CLIENTS' })).toBe('كل العملاء');
    expect(audienceLabel({ mode: 'SELECTED', listIds: ['a'], clientIds: ['b', 'c', 'd'] })).toBe(
      'قائمة واحدة و3 عملاء',
    );
    expect(audienceLabel({ mode: 'SELECTED', clientIds: ['b'] })).toBe('عميل واحد');
  });

  it('only a private choice goes to the server', () => {
    expect(isPrivateChoice(undefined)).toBe(false);
    expect(isPrivateChoice({ mode: 'EVERYONE' })).toBe(false);
    expect(audienceBody({ mode: 'EVERYONE' })).toEqual({});
    expect(audienceBody({ mode: 'ALL_CLIENTS', listIds: ['x'] })).toEqual({
      audience: { mode: 'ALL_CLIENTS' },
    });
    expect(audienceBody({ mode: 'SELECTED', clientIds: ['c'] })).toEqual({
      audience: { mode: 'SELECTED', clientIds: ['c'], listIds: [] },
    });
  });
});

describe('matches in the audience (D2)', () => {
  const match = { propertyId: 'ad-1', clientIds: ['a', 'b', 'c'] };

  it('picking them makes the story private, keeping what was chosen or left out', () => {
    expect(withMatch({ mode: 'EVERYONE' }, match)).toEqual({ mode: 'SELECTED', match });
    expect(
      withMatch({ mode: 'SELECTED', listIds: ['l'], exclude: { clientIds: ['x'] } }, match),
    ).toEqual({ mode: 'SELECTED', listIds: ['l'], exclude: { clientIds: ['x'] }, match });
  });

  it('they go to the server with their ad', () => {
    expect(audienceBody({ mode: 'SELECTED', match })).toEqual({
      audience: { mode: 'SELECTED', clientIds: [], listIds: [], match },
    });
    expect(audienceLabel({ mode: 'SELECTED', match })).toBe('3 عملاء مطابقين');
  });

  it('another ad takes them off, and never makes the story public', () => {
    const choice = withMatch({ mode: 'EVERYONE' }, match);
    expect(forListing(choice, 'ad-1')).toBe(choice);
    const left = forListing(choice, 'ad-2');
    expect(left).toEqual({ mode: 'SELECTED' });
    expect(nothingChosen(left)).toBe(true);
    expect(nothingChosen(choice)).toBe(false);
    expect(nothingChosen({ mode: 'EVERYONE' })).toBe(false);
    expect(nothingChosen({ mode: 'SELECTED', segmentIds: ['s'] })).toBe(false);
  });

  it('the audience sheet follows matches picked outside it, and can take them off', async () => {
    mockLists = [list('l-1', 'VIP')];
    const onChange = jest.fn();
    const props = { ref: createRef<never>(), onChange };
    await render(<AudienceSheet {...props} value={{ mode: 'EVERYONE' }} />);
    expect(screen.queryByTestId('audience-match')).toBeNull();
    await screen.rerender(<AudienceSheet {...props} value={{ mode: 'SELECTED', match }} />);
    expect(screen.getByText('3 عملاء مطابقين')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenLastCalledWith({
      mode: 'SELECTED',
      listIds: [],
      clientIds: [],
      match,
    });
    await fireEvent.press(screen.getByTestId('audience-match'));
    await fireEvent.press(screen.getByTestId('audience-list-l-1'));
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenLastCalledWith({
      mode: 'SELECTED',
      listIds: ['l-1'],
      clientIds: [],
    });
  });
});

describe('AudienceSheet', () => {
  beforeEach(() => {
    mockLists = [list('l-1', 'VIP')];
    mockClients = [client('c-1', 'سارة'), client('c-2', 'خارجي', true)];
  });

  it('everyone → all clients, then «تم»', async () => {
    const onChange = jest.fn();
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'EVERYONE' }} onChange={onChange} />);
    expect(screen.queryByTestId('audience-help')).toBeNull();
    await fireEvent.press(screen.getByTestId('audience-mode-ALL_CLIENTS'));
    expect(screen.getByTestId('audience-help')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenCalledWith({ mode: 'ALL_CLIENTS' });
  });

  it('A2: a segment alone is a choice, and goes to the composer', async () => {
    mockSegments = [{ id: 's-1', name: 'مشترون', count: 3 }];
    const onChange = jest.fn();
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'EVERYONE' }} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId('audience-mode-SELECTED'));
    expect(screen.getByText('3 عملاء الآن')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audience-segment-s-1'));
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenCalledWith({
      mode: 'SELECTED',
      listIds: [],
      clientIds: [],
      segmentIds: ['s-1'],
    });
    mockSegments = [];
  });

  it('chosen: lists and app clients only, «تم» needs at least one', async () => {
    const onChange = jest.fn();
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'EVERYONE' }} onChange={onChange} />);
    await fireEvent.press(screen.getByTestId('audience-mode-SELECTED'));
    // Clients outside the app can't see stories: not offered
    expect(screen.getByTestId('audience-client-c-1')).toBeTruthy();
    expect(screen.queryByTestId('audience-client-c-2')).toBeNull();
    expect(screen.getByTestId('audience-done').props.accessibilityState).toMatchObject({
      disabled: true,
    });

    await fireEvent.press(screen.getByTestId('audience-list-l-1'));
    await fireEvent.press(screen.getByTestId('audience-client-c-1'));
    expect(screen.getByText('تم (2)')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenCalledWith({
      mode: 'SELECTED',
      listIds: ['l-1'],
      clientIds: ['c-1'],
    });
  });

  it('starts from the current choice', async () => {
    await render(
      <AudienceSheet
        ref={createRef()}
        value={{ mode: 'SELECTED', listIds: ['l-1'], clientIds: [] }}
        onChange={jest.fn()}
      />,
    );
    expect(screen.getByTestId('audience-mode-SELECTED').props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(screen.getByTestId('audience-list-l-1').props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it('empty book: says so', async () => {
    mockLists = [];
    mockClients = [client('c-2', 'خارجي', true)];
    await render(
      <AudienceSheet ref={createRef()} value={{ mode: 'SELECTED' }} onChange={jest.fn()} />,
    );
    expect(screen.getByText('لا توجد قوائم بعد')).toBeTruthy();
    expect(screen.getByText('لا يوجد عملاء لديهم التطبيق في قائمتك')).toBeTruthy();
  });
});

describe('exclusions (A4)', () => {
  beforeEach(() => {
    mockLists = [list('l-1', 'VIP'), list('l-2', 'إيجار')];
    mockClients = [client('c-1', 'سارة'), client('c-3', 'خالد')];
  });

  it('labels and sends what is left out, only when something is', () => {
    expect(
      audienceLabel({ mode: 'ALL_CLIENTS', exclude: { listIds: ['l-2'], clientIds: ['c-1'] } }),
    ).toBe('كل العملاء · مستثنى 2');
    expect(audienceLabel({ mode: 'ALL_CLIENTS', exclude: {} })).toBe('كل العملاء');
    expect(audienceBody({ mode: 'ALL_CLIENTS', exclude: { listIds: ['l-2'] } })).toEqual({
      audience: { mode: 'ALL_CLIENTS', exclude: { clientIds: [], listIds: ['l-2'] } },
    });
    expect(audienceBody({ mode: 'ALL_CLIENTS', exclude: { listIds: [] } })).toEqual({
      audience: { mode: 'ALL_CLIENTS' },
    });
    // Never sent for everyone
    expect(audienceBody({ mode: 'EVERYONE', exclude: { listIds: ['l-2'] } })).toEqual({});
  });

  it('closed by default; all clients except a list and a client', async () => {
    const onChange = jest.fn();
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'EVERYONE' }} onChange={onChange} />);
    // No exclusions for a story for everyone
    expect(screen.queryByTestId('audience-exclude-toggle')).toBeNull();
    await fireEvent.press(screen.getByTestId('audience-mode-ALL_CLIENTS'));
    expect(screen.queryByTestId('audience-exclude-list-l-2')).toBeNull();

    await fireEvent.press(screen.getByTestId('audience-exclude-toggle'));
    await fireEvent.press(screen.getByTestId('audience-exclude-list-l-2'));
    await fireEvent.press(screen.getByTestId('audience-exclude-client-c-3'));
    expect(screen.getByText('استثناء · مستثنى 2')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenCalledWith({
      mode: 'ALL_CLIENTS',
      exclude: { listIds: ['l-2'], clientIds: ['c-3'] },
    });
  });

  it('opens on what was excluded before; switching to everyone drops it', async () => {
    const onChange = jest.fn();
    await render(
      <AudienceSheet
        ref={createRef()}
        value={{ mode: 'SELECTED', listIds: ['l-1'], exclude: { clientIds: ['c-1'] } }}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByTestId('audience-exclude-client-c-1').props.accessibilityState,
    ).toMatchObject({ checked: true });
    await fireEvent.press(screen.getByTestId('audience-mode-EVERYONE'));
    await fireEvent.press(screen.getByTestId('audience-done'));
    expect(onChange).toHaveBeenCalledWith({ mode: 'EVERYONE' });
  });
});

const preview = (over: Partial<AudiencePreview> = {}): AudiencePreview => ({
  total: 2,
  sources: [
    { kind: 'client', count: 1 },
    { kind: 'list', listId: 'l-1', name: 'VIP', count: 1 },
  ],
  members: [
    { clientId: 'c-1', name: 'سارة', avatarUrl: null, reason: { kind: 'client' } },
    {
      clientId: 'c-3',
      name: 'خالد',
      avatarUrl: null,
      reason: { kind: 'list', listId: 'l-1', name: 'VIP' },
    },
  ],
  more: 0,
  excluded: [{ clientId: 'c-9', name: 'سالم', avatarUrl: null }],
  external: [{ clientId: 'c-7', name: 'منى', avatarUrl: null }],
  ...over,
});

describe('audience preview (A5)', () => {
  beforeEach(() => {
    mockLists = [list('l-1', 'VIP')];
    mockClients = [client('c-1', 'سارة')];
    mockPreview = undefined;
    mockPreviewCalls.length = 0;
  });

  it('the sheet counts the draft live; nothing asked for «الجميع»', async () => {
    mockPreview = preview({ total: 43 });
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'EVERYONE' }} onChange={jest.fn()} />);
    expect(screen.queryByTestId('audience-count')).toBeNull();
    expect(mockPreviewCalls.at(-1)).toMatchObject({ enabled: false });

    await fireEvent.press(screen.getByTestId('audience-mode-ALL_CLIENTS'));
    expect(screen.getByTestId('audience-count').props.children).toBe('سيرى القصة 43 عملاء');
    expect(mockPreviewCalls.at(-1)).toEqual({ choice: { mode: 'ALL_CLIENTS' }, enabled: true });
    expect(screen.getByTestId('audience-show')).toBeTruthy();
  });

  it('chosen: no count until something is picked', async () => {
    mockPreview = preview({ total: 1 });
    await render(<AudienceSheet ref={createRef()} value={{ mode: 'SELECTED' }} onChange={jest.fn()} />);
    expect(screen.queryByTestId('audience-count')).toBeNull();
    await fireEvent.press(screen.getByTestId('audience-list-l-1'));
    expect(screen.getByTestId('audience-count').props.children).toBe('سيرى القصة عميل واحد');
  });

  it('the preview: total, sources, people with why, excluded, outside the app', async () => {
    await render(
      <AudiencePreviewSheet ref={createRef()} preview={preview()} loading={false} failed={false} />,
    );
    expect(screen.getByText('سيرى القصة 2 عملاء')).toBeTruthy();
    expect(screen.getByText('عملاء محددون · 1')).toBeTruthy();
    expect(screen.getByText('قائمة VIP · 1')).toBeTruthy();
    expect(screen.getByTestId('audience-preview-member-c-3')).toBeTruthy();
    expect(screen.getByText('قائمة VIP')).toBeTruthy();
    expect(screen.getByText('مستثنون')).toBeTruthy();
    expect(screen.getByTestId('audience-preview-excluded-c-9')).toBeTruthy();
    expect(screen.getByText('خارج التطبيق، لن يروا القصة')).toBeTruthy();
    expect(screen.getByTestId('audience-preview-external-c-7')).toBeTruthy();
  });

  it('nobody, more than listed, and a failure', async () => {
    await render(
      <AudiencePreviewSheet
        ref={createRef()}
        preview={preview({ total: 0, members: [], sources: [], excluded: [], external: [] })}
        loading={false}
        failed={false}
      />,
    );
    expect(screen.getByText('لن يرى القصة أحد')).toBeTruthy();
    expect(screen.getByText('لا يوجد في هذا الجمهور عملاء لديهم التطبيق')).toBeTruthy();

    await render(
      <AudiencePreviewSheet ref={createRef()} preview={preview({ more: 12 })} loading={false} failed={false} />,
    );
    expect(screen.getByText('و12 آخرون')).toBeTruthy();

    await render(<AudiencePreviewSheet ref={createRef()} preview={undefined} loading={false} failed />);
    expect(screen.getByText('تعذر عرض الجمهور')).toBeTruthy();
  });
});
