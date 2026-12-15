import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import StepperInput from '@/shared/components/filters/StepperInput';

import OfficeListingCard from '../OfficeListingCard';

jest.mock('expo-image', () => ({ Image: 'Image' }));

const listing = {
  id: 'ad-1',
  type: 'SALE' as const,
  category: 'COMMERCIAL',
  price: 50000,
  images: ['https://example.test/a.jpg'],
  isFeatured: false,
  featuredUntil: null,
  views: 0,
  favoritesCount: 0,
  chatsCount: 2,
};

type Node = { type: string; props: Record<string, unknown>; children?: unknown[] | null };

// The first photo (expo-image is mocked as a plain 'Image' element)
const photoStyle = (tree: unknown) => {
  const visit = (node: unknown): Node | null => {
    if (!node || typeof node !== 'object') return null;
    if (Array.isArray(node)) {
      for (const child of node) {
        const found = visit(child);
        if (found) return found;
      }
      return null;
    }
    const n = node as Node;
    if (n.type === 'Image') return n;
    return visit(n.children ?? null);
  };
  return StyleSheet.flatten(visit(tree)?.props.style as never);
};

describe('OfficeListingCard', () => {
  it('is 247pt in the row, and fills the given width when it is the only ad', async () => {
    const row = await render(<OfficeListingCard listing={listing} />);
    expect(photoStyle(row.toJSON())).toMatchObject({ width: 247, height: 163 });

    const single = await render(<OfficeListingCard listing={listing} width={343} />);
    // The photo keeps the card's shape (163 / 247)
    expect(photoStyle(single.toJSON())).toMatchObject({ width: 343, height: 226 });
  });

  it('gives the price a line tall enough for its digits (QA: cut at the top)', async () => {
    const screen = await render(<OfficeListingCard listing={listing} />);
    expect(screen.getByText('50,000').props.className).toContain('leading-[32px]');
  });
});

describe('StepperInput', () => {
  it('fills a row by default, and stays its own height when stacked (QA: collapsed over الدخل الشهري)', async () => {
    const inRow = await render(<StepperInput title="غرف" value={1} onChange={jest.fn()} />);
    expect(inRow.toJSON()).toMatchObject({ props: { className: 'flex-1' } });
    const stacked = await render(
      <StepperInput title="عدد الوحدات أو المحلات" value={0} onChange={jest.fn()} stacked />,
    );
    expect(stacked.toJSON()).toMatchObject({ props: { className: 'w-full' } });
  });
});
