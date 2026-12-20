import { AVATAR_PILL_OPEN_WIDTH } from '@/shared/components/avatar-pill/constants';

import { BAR_GAP, CENTRE_SIZE, homeBarLayout } from '../layout';

describe('homeBarLayout', () => {
  // Phones of 320 to 430pt with 16pt margins, then a tablet's column
  it.each([288, 328, 343, 361, 370, 398, 648])(
    'at %ipt the two sides and the centre fit, and the open pill never reaches the switch',
    (bar) => {
      const { side, pillOpen } = homeBarLayout(bar);
      expect(2 * side + CENTRE_SIZE + 2 * BAR_GAP).toBeLessThanOrEqual(bar);
      expect(side + BAR_GAP + pillOpen).toBeLessThanOrEqual(bar);
      expect(pillOpen).toBeGreaterThanOrEqual(side);
    },
  );

  it('from a 360pt phone up, the open pill gets its full width', () => {
    expect(homeBarLayout(328).pillOpen).toBe(AVATAR_PILL_OPEN_WIDTH);
  });

  it('the centre steps aside on a phone and stays on a tablet', () => {
    expect(homeBarLayout(343).hidesCentre).toBe(true);
    expect(homeBarLayout(648).hidesCentre).toBe(false);
  });
});
