import { redirectSystemPath, siteLinkPath } from '../+native-intent';

const ID = '3f2b6c1e-8a4d-4c2e-9b1a-7d5e6f8a9b0c';

describe('+native-intent: links from outside the app', () => {
  it('a shared reel link opens that reel, as the site\'s «فتح في التطبيق» does', () => {
    expect(siteLinkPath(`https://buyootna.cloud/reels/${ID}`)).toBe(`/reels?startId=${ID}`);
    expect(siteLinkPath(`https://www.buyootna.cloud/reels/${ID}/`)).toBe(`/reels?startId=${ID}`);
    expect(siteLinkPath(`https://buyootna.cloud/reels/${ID}?utm_source=whatsapp`)).toBe(
      `/reels?startId=${ID}`,
    );
    expect(siteLinkPath(`/reels/${ID}`)).toBe(`/reels?startId=${ID}`);
  });

  it.each(['https://buyootna.com', 'https://buyootna.cloud', 'https://dev.buyootna.com', ''])(
    'a shared profile or ad opens in the app (%s)',
    (site) => {
      expect(siteLinkPath(`${site}/companies/${ID}`)).toBe(`/company/${ID}`);
      expect(siteLinkPath(`${site}/offices/${ID}?utm_source=whatsapp`)).toBe(`/office/${ID}`);
      expect(siteLinkPath(`${site}/properties/${ID}/`)).toBe(`/property/${ID}`);
      // How ads were shared until Dec 2026
      expect(siteLinkPath(`${site}/property/${ID}`)).toBe(`/property/${ID}`);
    },
  );

  it('the lists themselves and lookalike sites are not one thing\'s link', () => {
    expect(siteLinkPath('https://buyootna.com/companies')).toBeNull();
    expect(siteLinkPath('https://buyootna.com/companies/')).toBeNull();
    expect(siteLinkPath(`https://buyootna.com.evil.example/companies/${ID}`)).toBeNull();
    expect(siteLinkPath(`https://evilbuyootna.com/companies/${ID}`)).toBeNull();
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
