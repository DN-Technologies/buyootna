import { realPhoto } from './avatar';

describe('realPhoto', () => {
  it('drops empty values and the old via.placeholder.com stand-in', () => {
    expect(realPhoto(null)).toBeUndefined();
    expect(realPhoto('')).toBeUndefined();
    expect(realPhoto('https://via.placeholder.com/150')).toBeUndefined();
    expect(realPhoto('http://VIA.placeholder.com/40x40')).toBeUndefined();
    expect(realPhoto('https://s3.example/a.jpg')).toBe(
      'https://s3.example/a.jpg',
    );
  });
});
