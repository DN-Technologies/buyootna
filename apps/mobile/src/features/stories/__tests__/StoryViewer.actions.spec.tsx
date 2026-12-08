/* eslint-disable @typescript-eslint/no-require-imports */
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import {
  chatService,
  mockBlock,
  mockRouter,
  mockShowAlert,
  setupStoryViewer,
  storiesService,
  StoryViewer,
} from './storyViewer.harness';

describe('StoryViewer: listing, reply, menu, report, block', () => {
  setupStoryViewer();

  it('the listing link opens the listing', async () => {
    const screen = await render(<StoryViewer authorId="a2" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-open-property'));
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/property/p1');
  });

  it('a reply opens the chat with the author, about the linked listing', async () => {
    (chatService.createConversation as jest.Mock).mockResolvedValue({ id: 'c1' });
    const screen = await render(<StoryViewer authorId="a2" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-reply'));
    });
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/chat/[id]',
        params: expect.objectContaining({
          id: 'c1',
          storyMediaType: 'IMAGE',
          storyThumbnail: expect.stringContaining('https://s3.test/'),
          storyAuthorId: 'a2',
          storyId: expect.any(String),
        }),
      }),
    );
    expect(chatService.createConversation).toHaveBeenCalledWith('a2', 'p1');
  });

  // QA: ⋮ showed nothing — the app's alert opened behind the full-screen
  // story and appeared only once it closed. WhatsApp style: a menu inside it
  it('⋮ opens the menu inside the story (no app alert), and a tap outside closes it', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-options'));
    });
    expect(screen.getByTestId('story-menu')).toBeTruthy();
    expect(screen.getByText('حظر الحساب')).toBeTruthy();
    expect(screen.getByText('إبلاغ عن القصة')).toBeTruthy();
    expect(mockShowAlert).not.toHaveBeenCalled();

    await act(() => {
      fireEvent.press(screen.getByTestId('story-menu-backdrop'));
    });
    expect(screen.queryByTestId('story-menu')).toBeNull();
  });

  it('reports the story through the report sheet, then says so inside the story', async () => {
    (storiesService.report as jest.Mock).mockResolvedValue(undefined);
    const { present } = require('@gorhom/bottom-sheet');
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-options'));
    });
    await act(() => {
      fireEvent.press(screen.getByTestId('story-menu-report'));
    });
    expect(present).toHaveBeenCalled();
    await act(() => {
      fireEvent.press(screen.getByText('احتيال أو نصب'));
    });
    await act(() => {
      fireEvent.press(screen.getByText('إرسال البلاغ'));
    });
    await waitFor(() =>
      expect(storiesService.report).toHaveBeenCalledWith(
        's2',
        'احتيال أو نصب',
        undefined,
      ),
    );
    expect(await screen.findByTestId('story-toast')).toHaveTextContent(/تم إرسال البلاغ/);
    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it("⋮ › حظر الحساب confirms inside the story, blocks and closes the viewer", async () => {
    mockBlock.mockResolvedValue(null);
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-options'));
    });
    await act(() => {
      fireEvent.press(screen.getByTestId('story-menu-block'));
    });
    expect(screen.getByText('حظر شركة a1؟')).toBeTruthy();
    await act(() => {
      fireEvent.press(screen.getByText('حظر'));
    });
    await waitFor(() => expect(mockBlock).toHaveBeenCalledWith({ identityId: 'a1' }));
    expect(mockRouter.back).toHaveBeenCalled();
    expect(mockShowAlert).not.toHaveBeenCalled();
  });

  it('a failed block says why inside the story and keeps it open', async () => {
    mockBlock.mockResolvedValue('تعذر الحظر');
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => {
      fireEvent.press(screen.getByTestId('story-options'));
    });
    await act(() => {
      fireEvent.press(screen.getByTestId('story-menu-block'));
    });
    await act(() => {
      fireEvent.press(screen.getByText('حظر'));
    });
    expect(await screen.findByTestId('story-toast')).toHaveTextContent('تعذر الحظر');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});
