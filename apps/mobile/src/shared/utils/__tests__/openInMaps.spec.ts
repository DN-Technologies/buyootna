import { Platform } from 'react-native';

import { mapsUrl, openInMaps } from '../openInMaps';
import { openUrlThrottled } from '../openUrl';

jest.mock('../openUrl', () => ({
  openUrlThrottled: jest.fn().mockResolvedValue(true),
}));

const as = (os: 'ios' | 'android') =>
  jest.replaceProperty(Platform, 'OS', os);

// Owner: a company's address opens the map
describe('mapsUrl', () => {
  afterEach(() => jest.restoreAllMocks());

  it('iOS: Apple Maps at the pin, or searching the address', () => {
    as('ios');
    expect(mapsUrl('الشرق', 29.37, 47.98)).toBe(
      `maps://?q=${encodeURIComponent('الشرق')}&ll=29.37,47.98`,
    );
    expect(mapsUrl('الشرق')).toBe(`maps://?q=${encodeURIComponent('الشرق')}`);
  });

  it('Android: the maps app at the pin, or searching the address', () => {
    as('android');
    expect(mapsUrl('الشرق', 29.37, 47.98)).toBe(
      `geo:29.37,47.98?q=29.37,47.98(${encodeURIComponent('الشرق')})`,
    );
    expect(mapsUrl('الشرق', null, null)).toBe(
      `geo:0,0?q=${encodeURIComponent('الشرق')}`,
    );
  });

  it('nothing to open without a place', () => {
    expect(mapsUrl('  ')).toBeNull();
  });

  it('openInMaps opens it once', () => {
    as('ios');
    openInMaps('الشرق', 29.37, 47.98);
    expect(openUrlThrottled).toHaveBeenCalledWith(
      `maps://?q=${encodeURIComponent('الشرق')}&ll=29.37,47.98`,
    );
  });
});
