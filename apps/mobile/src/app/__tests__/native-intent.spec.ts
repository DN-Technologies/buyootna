import { redirectSystemPath, reelLinkPath } from '../+native-intent';

const ID = '3f2b6c1e-8a4d-4c2e-9b1a-7d5e6f8a9b0c';

describe('+native-intent: links from outside the app', () => {
  it('a shared reel link opens that reel, as the site\'s «فتح في التطبيق» does', () => {
    expect(reelLinkPath(`https://buyootna.cloud/reels/${ID}`)).toBe(`/reels?startId=${ID}`);
    expect(reelLinkPath(`https://www.buyootna.cloud/reels/${ID}/`)).toBe(`/reels?startId=${ID}`);
    expect(reelLinkPath(`https://buyootna.cloud/reels/${ID}?utm_source=whatsapp`)).toBe(
      `/reels?startId=${ID}`,
    );
    expect(reelLinkPath(`/reels/${ID}`)).toBe(`/reels?startId=${ID}`);
  });

  it('leaves anything else where it pointed', () => {
    expect(redirectSystemPath({ path: 'buyootnamobile://reels?startId=x', initial: true })).toBe(
      'buyootnamobile://reels?startId=x',
    );
    expect(redirectSystemPath({ path: '/reels/new', initial: false })).toBe('/reels/new');
    expect(redirectSystemPath({ path: 'https://other.example/reels/x', initial: true })).toBe(
      'https://other.example/reels/x',
    );
    expect(redirectSystemPath({ path: `/property/${ID}`, initial: false })).toBe(`/property/${ID}`);
  });
});
