import { render } from '@testing-library/react-native';

import ListerProfileSnippet from '../ListerProfileSnippet';

const base = {
  name: 'الغانم للمقاولات',
  joinedDate: '10/2026',
  rating: 0,
  avatarUrl: '',
};

// Owner: the verified mark beside the name, when the account is verified
describe('ListerProfileSnippet', () => {
  it('a verified publisher has the «موثق» seal right after the name', async () => {
    const { getByTestId, toJSON } = await render(
      <ListerProfileSnippet {...base} isVerified />,
    );
    expect(getByTestId('lister-verified').props.accessibilityLabel).toBe('موثق');
    const text = JSON.stringify(toJSON());
    expect(text.indexOf('الغانم للمقاولات')).toBeLessThan(
      text.indexOf('lister-verified'),
    );
    expect(text.indexOf('lister-verified')).toBeLessThan(text.indexOf('مضيف في بيوتنا'));
  });

  it('no seal when not verified, nor when it is unknown', async () => {
    const off = await render(<ListerProfileSnippet {...base} isVerified={false} />);
    expect(off.queryByTestId('lister-verified')).toBeNull();
    off.unmount();
    const unknown = await render(<ListerProfileSnippet {...base} />);
    expect(unknown.queryByTestId('lister-verified')).toBeNull();
  });
});
