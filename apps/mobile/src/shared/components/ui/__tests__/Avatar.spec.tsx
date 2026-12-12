import { render } from '@testing-library/react-native';

import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';

import Avatar from '../Avatar';

describe('Avatar', () => {
  it('renders the given photo when a uri is provided', async () => {
    const { getByTestId, queryByTestId } = await render(
      <Avatar uri="https://example.com/photo.jpg" testID="avatar" />,
    );

    // expo-image (cached on disk) hands its view the source as a list
    expect([getByTestId('avatar-photo').props.source].flat()).toContainEqual(
      expect.objectContaining({ uri: 'https://example.com/photo.jpg' }),
    );
    expect(queryByTestId('avatar-fallback')).toBeNull();
  });

  // Owner: each kind of account has its own default picture
  it.each(['COMPANY', 'OFFICE', 'INDIVIDUAL'] as const)(
    "no photo: the %s account's default picture, not its letter",
    async (type) => {
      const { getByTestId, queryByTestId } = await render(
        <Avatar type={type} name="دار العقار" testID="avatar" />,
      );
      expect([getByTestId('avatar-default').props.source].flat()).toContainEqual(
        DEFAULT_AVATARS[type],
      );
      expect(queryByTestId('avatar-initials')).toBeNull();
    },
  );

  // With no photo, kind unknown: a person icon drawn locally (as the avatar pill), never a
  // third-party placeholder URL (https://via.placeholder.com) that showed a
  // plain gray box when the request was slow, blocked, or down.
  it.each([null, undefined, ''])(
    'renders the person-icon fallback, not the photo path, when uri is %p',
    async (uri) => {
      const { getByTestId, queryByTestId } = await render(
        <Avatar uri={uri} testID="avatar" />,
      );

      expect(getByTestId('avatar-fallback')).toBeTruthy();
      expect(queryByTestId('avatar-photo')).toBeNull();
    },
  );
});
