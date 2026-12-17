import { adContactWithOwnerPrefs, adNumbersVisible } from './ad-contact.rules';

describe('adNumbersVisible', () => {
  it.each([
    [{ showPhone: false, showWhatsapp: false }, false],
    [{ showPhone: true, showWhatsapp: false }, true],
    [{ showPhone: false, showWhatsapp: true }, true],
    [{ showPhone: true, showWhatsapp: true }, true],
    [{}, true],
  ])('%j → numbers sent: %s', (ad, expected) => {
    expect(adNumbersVisible(ad)).toBe(expected);
  });
});

describe('adContactWithOwnerPrefs', () => {
  const ad = {
    showPhone: true,
    showWhatsapp: true,
    phoneNumber: '+96550000000',
    whatsappNumber: '+96550000001',
  };

  it('both owner switches off: no button, no number', () => {
    expect(
      adContactWithOwnerPrefs(ad, 'INDIVIDUAL', {
        showPhone: false,
        showWhatsapp: false,
      }),
    ).toEqual({
      showPhone: false,
      showWhatsapp: false,
      phoneNumber: null,
      whatsappNumber: null,
      numbersVisible: false,
    });
  });

  it('one owner switch off hides that button only', () => {
    expect(
      adContactWithOwnerPrefs(ad, 'INDIVIDUAL', { showPhone: false }),
    ).toMatchObject({
      showPhone: false,
      showWhatsapp: true,
      numbersVisible: true,
    });
    expect(
      adContactWithOwnerPrefs(ad, 'INDIVIDUAL', { showWhatsapp: false }),
    ).toMatchObject({ showPhone: true, showWhatsapp: false });
  });

  it("the owner can't turn on what the ad was published without", () => {
    expect(
      adContactWithOwnerPrefs(
        { ...ad, showPhone: false, showWhatsapp: false },
        'INDIVIDUAL',
        { showPhone: true, showWhatsapp: true },
      ),
    ).toMatchObject({
      showPhone: false,
      showWhatsapp: false,
      phoneNumber: null,
    });
  });

  it.each(['COMPANY', 'OFFICE'])(
    'a %s ad keeps its own contact number',
    (type) => {
      expect(
        adContactWithOwnerPrefs(ad, type, {
          showPhone: false,
          showWhatsapp: false,
        }),
      ).toMatchObject({ showPhone: true, phoneNumber: '+96550000000' });
    },
  );

  it('an office with «السماح بالاتصال المباشر» off sends no number', () => {
    expect(
      adContactWithOwnerPrefs(ad, 'OFFICE', null, { adsAllowCall: false }),
    ).toEqual({
      showPhone: false,
      showWhatsapp: false,
      phoneNumber: null,
      whatsappNumber: null,
      numbersVisible: false,
    });
  });

  it("the office's switch on keeps what each ad was published with", () => {
    const on = { adsAllowCall: true };
    expect(adContactWithOwnerPrefs(ad, 'OFFICE', null, on)).toMatchObject({
      showPhone: true,
      phoneNumber: '+96550000000',
    });
    expect(
      adContactWithOwnerPrefs({ ...ad, showPhone: false }, 'OFFICE', null, on),
    ).toMatchObject({ showPhone: false });
  });
});
