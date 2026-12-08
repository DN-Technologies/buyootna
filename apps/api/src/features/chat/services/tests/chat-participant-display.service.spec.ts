import { PrismaService } from 'src/core/prisma/prisma.service';

import { ChatParticipantDisplayService } from '../chat-participant-display.service';

// QA: Chats showed a grey circle for users without a photo, where the
// profile shows their initial; older accounts still have the app's old
// via.placeholder.com stand-in saved as their photo
const OLD_PLACEHOLDER = 'https://via.placeholder.com/150';
const NO_PHOTO = '@/assets/images/no-image.png';

describe('ChatParticipantDisplayService.resolve: avatars', () => {
  const prisma = {
    identity: { findFirst: jest.fn() },
    user: { findUnique: jest.fn() },
  };
  const service = new ChatParticipantDisplayService(
    prisma as unknown as PrismaService,
  );
  const person = (
    individualAvatar: string | null,
    userAvatar: string | null,
  ) => ({
    userId: 'u1',
    identity: {
      individualData: { name: 'سارة', avatarUrl: individualAvatar },
      user: { name: 'سارة', avatarUrl: userAvatar },
    },
  });

  it('the old placeholder is no photo: the app draws the initial', async () => {
    await expect(
      service.resolve(person(null, OLD_PLACEHOLDER)),
    ).resolves.toEqual({
      name: 'سارة',
      avatarUrl: NO_PHOTO,
    });
    await expect(
      service.resolve(person(OLD_PLACEHOLDER, null)),
    ).resolves.toMatchObject({
      avatarUrl: NO_PHOTO,
    });
  });

  it('a real photo is kept, even behind an old placeholder', async () => {
    await expect(
      service.resolve(person(OLD_PLACEHOLDER, 'https://s3.example/u1.jpg')),
    ).resolves.toMatchObject({ avatarUrl: 'https://s3.example/u1.jpg' });
    await expect(
      service.resolve(person('https://s3.example/me.jpg', OLD_PLACEHOLDER)),
    ).resolves.toMatchObject({ avatarUrl: 'https://s3.example/me.jpg' });
  });

  it('a legacy participant (no identity) skips it too', async () => {
    prisma.identity.findFirst.mockResolvedValue(null);
    prisma.user.findUnique.mockResolvedValue({
      name: 'خالد',
      avatarUrl: OLD_PLACEHOLDER,
    });
    await expect(
      service.resolve({ userId: 'u2', identity: null }),
    ).resolves.toEqual({
      name: 'خالد',
      avatarUrl: NO_PHOTO,
    });
  });
});
