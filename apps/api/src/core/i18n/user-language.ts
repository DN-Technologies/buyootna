import type { PrismaService } from '../prisma/prisma.service';
import type { AppLanguage } from './app-language';

/**
 * The app language of a user's most recently used device
 * (Session.language), for what is sent to them outside their own request,
 * such as an email after an admin's decision. Arabic when none is known.
 */
export async function userLanguage(
  prisma: Pick<PrismaService, 'session'>,
  userId: string,
): Promise<AppLanguage> {
  const session = await prisma.session.findFirst({
    where: { userId, isActive: true, language: { not: null } },
    orderBy: { lastActive: 'desc' },
    select: { language: true },
  });
  return session?.language === 'en' ? 'en' : 'ar';
}
