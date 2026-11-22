import { fireEvent, render } from '@testing-library/react-native';

import CompanyGalleryTab from '../CompanyGalleryTab';

// The full-screen viewer, as a probe
const mockOpenViewer = jest.fn();
jest.mock('@/shared/components/media/ImageViewer', () => ({
  useImageViewer: () => ({ open: mockOpenViewer, viewer: null }),
}));

const project = {
  id: 'p1',
  title: 'فيلا المطلاع',
  description: 'تشطيب كامل لفيلا من دورين',
  images: ['https://cdn/a.jpg'],
  imageUrl: 'https://cdn/a.jpg',
};
// An ad mixed into the list: no description
const ad = { id: 'ad1', title: 'شقة - حولي', images: ['https://cdn/b.jpg'], imageUrl: 'https://cdn/b.jpg' };

// QA: a project only opened its photos; now it opens «تفاصيل العمل»
describe('CompanyGalleryTab', () => {
  it('a project opens its details, from the photo or the text, with a line of its description', async () => {
    const onOpenProject = jest.fn();
    const { getByTestId, getByText } = await render(
      <CompanyGalleryTab projects={[project, ad]} onOpenProject={onOpenProject} />,
    );
    expect(getByText('تشطيب كامل لفيلا من دورين')).toBeTruthy();
    await fireEvent.press(getByTestId('company-project-photo-p1'));
    await fireEvent.press(getByTestId('company-project-open-p1'));
    expect(onOpenProject).toHaveBeenCalledTimes(2);
    expect(onOpenProject).toHaveBeenCalledWith(project);
  });

  // QA: the title sat on the left under RTL, and the cards touched
  it('aligns the title right-to-left and spaces the cards', async () => {
    const { getByText, getByTestId } = await render(<CompanyGalleryTab projects={[project, ad]} />);
    expect(getByText('فيلا المطلاع')).toHaveStyle({ writingDirection: 'rtl' });
    expect(getByTestId('company-gallery-list').props.className).toContain('gap-4');
  });

  it('an ad keeps opening its photos, not a details page', async () => {
    const onOpenProject = jest.fn();
    const { getByTestId } = await render(
      <CompanyGalleryTab projects={[ad]} onOpenProject={onOpenProject} />,
    );
    await fireEvent.press(getByTestId('company-project-photo-ad1'));
    await fireEvent.press(getByTestId('company-project-open-ad1'));
    expect(onOpenProject).not.toHaveBeenCalled();
    expect(mockOpenViewer).toHaveBeenCalledWith(['https://cdn/b.jpg'], 0);
  });
});
