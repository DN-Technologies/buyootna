// QA: a long company name pushed «نشط منذ 27 دقيقة» off the card
import { render, screen } from '@testing-library/react-native';

import ProfileNameRow from '../ProfileNameRow';

const LONG = 'صرح الدار للتجارة العامه والمقاولات';
const activity = { label: 'نشط منذ 27 دقيقة', isOnline: false };

describe('ProfileNameRow', () => {
  it('a long name is shown whole, in the space the activity leaves', async () => {
    await render(<ProfileNameRow name={LONG} isVerified activity={activity} />);

    // Never cut to one line
    expect(screen.getByText(LONG).props.numberOfLines).toBeUndefined();
    const classes = (node: { props: { className?: string } }) =>
      node.props.className?.split(' ');
    expect(classes(screen.getByText(LONG))).toContain('shrink');
    expect(classes(screen.getByTestId('profile-name'))).toContain('flex-1');
    expect(classes(screen.getByTestId('profile-activity'))).toContain('shrink-0');
    expect(screen.getByText('نشط منذ 27 دقيقة').props.numberOfLines).toBe(1);
    expect(screen.getByTestId('verified-badge')).toBeTruthy();
  });

  it('no activity and not verified: just the name', async () => {
    await render(<ProfileNameRow name="المنار" activity={null} />);
    expect(screen.queryByTestId('profile-activity')).toBeNull();
    expect(screen.queryByTestId('verified-badge')).toBeNull();
  });
});
