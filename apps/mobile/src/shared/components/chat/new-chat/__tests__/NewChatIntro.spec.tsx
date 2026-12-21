import { fireEvent, render } from '@testing-library/react-native';

import { chatStarters } from '../chatStarters';
import NewChatIntro from '../NewChatIntro';

jest.mock('expo-image', () => ({ Image: 'Image' }));

describe('chatStarters', () => {
  it('a person asking about an ad gets questions about it', () => {
    const s = chatStarters({ me: 'INDIVIDUAL', about: 'property' });
    expect(s).toContain('هل العقار ما زال متاحاً؟');
    expect(s.length).toBeLessThanOrEqual(4);
  });

  it('a business answers rather than asks', () => {
    for (const me of ['COMPANY', 'OFFICE'] as const) {
      expect(chatStarters({ me, about: 'property' })).not.toContain(
        'هل العقار ما زال متاحاً؟',
      );
      expect(chatStarters({ me, about: 'request' })[0]).toMatch(/اطلعت على طلبك/);
    }
  });

  it('every case has between 2 and 4 different starters', () => {
    for (const me of ['INDIVIDUAL', 'COMPANY', 'OFFICE', null] as const) {
      for (const about of ['property', 'request', null] as const) {
        const s = chatStarters({ me, about });
        expect(s.length).toBeGreaterThanOrEqual(2);
        expect(s.length).toBeLessThanOrEqual(4);
        expect(new Set(s).size).toBe(s.length);
      }
    }
  });
});

describe('NewChatIntro', () => {
  const props = {
    name: 'المجد',
    avatarUrl: null,
    starters: ['هل العقار ما زال متاحاً؟', 'متى يمكنني معاينة العقار؟'],
  };

  it('a starter goes to the message box', async () => {
    const onPick = jest.fn();
    const screen = await render(<NewChatIntro {...props} onPickStarter={onPick} />);
    expect(screen.getByText('المجد')).toBeTruthy();
    await fireEvent.press(screen.getByText('متى يمكنني معاينة العقار؟'));
    expect(onPick).toHaveBeenCalledWith('متى يمكنني معاينة العقار؟');
  });

  it('opens the profile when there is one', async () => {
    const onOpen = jest.fn();
    const screen = await render(
      <NewChatIntro {...props} onPickStarter={jest.fn()} onOpenProfile={onOpen} />,
    );
    await fireEvent.press(screen.getByText('عرض الملف'));
    expect(onOpen).toHaveBeenCalled();
  });

  it('without a profile or starters: no link and no chips', async () => {
    const screen = await render(
      <NewChatIntro {...props} starters={[]} onPickStarter={jest.fn()} />,
    );
    expect(screen.queryByText('عرض الملف')).toBeNull();
    expect(screen.queryByTestId('new-chat-starters')).toBeNull();
    expect(screen.getByText(/لا تحوّل أي مبلغ/)).toBeTruthy();
  });
});
