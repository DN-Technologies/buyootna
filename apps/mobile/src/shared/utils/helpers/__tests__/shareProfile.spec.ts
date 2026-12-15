import { Share } from 'react-native';

import { shareProfile } from '../shareProfile';

const share = jest
  .spyOn(Share, 'share')
  .mockResolvedValue({ action: 'sharedAction' } as never);

describe('shareProfile', () => {
  beforeEach(() => share.mockClear());

  // QA: it sent https://buyootna.cloud, the site's front page
  it.each([
    ['COMPANY', 'https://buyootna.com/companies/c-1'],
    ['OFFICE', 'https://buyootna.com/offices/c-1'],
  ] as const)('sends the link to the profile itself (%s)', async (type, link) => {
    await shareProfile({ id: 'c-1', type, name: 'الإقليم' });
    expect(share).toHaveBeenCalledWith({
      title: 'الإقليم',
      message: `تابع الإقليم على بيوتنا\n${link}`,
    });
  });
});
