import { Prisma } from '@prisma/client';

import {
  PUBLIC_STORY_WHERE,
  storyVisibleSql,
  storyVisibleWhere,
} from '../stories.visibility';
import { rankQuery } from '../stories-feed.service';

const VIEWER = 'viewer-ident';

describe('story visibility (A1): one rule, two forms', () => {
  it('Prisma: the author, or (not paused, E3) for everyone or one of its people', () => {
    expect(storyVisibleWhere(VIEWER)).toEqual({
      OR: [
        { identityId: VIEWER },
        {
          campaignPausedAt: null,
          OR: [
            { audience: 'EVERYONE' },
            { audienceMembers: { some: { viewerIdentityId: VIEWER } } },
          ],
        },
      ],
    });
  });

  it('SQL: the same three cases, the viewer only ever as a parameter', () => {
    const sql = storyVisibleSql(VIEWER);
    const text = sql.sql.replace(/\s+/g, ' ');
    expect(text).toContain(
      `( s."identityId" = ? OR ( s."campaignPausedAt" IS NULL AND ( s.audience = 'EVERYONE'`,
    );
    expect(text).toContain(
      `EXISTS ( SELECT 1 FROM "StoryAudienceMember" m WHERE m."storyId" = s.id AND m."viewerIdentityId" = ? )`,
    );
    expect(sql.values).toEqual([VIEWER, VIEWER]);
    expect(text).not.toContain(VIEWER);
  });

  it('SQL with another alias', () => {
    const text = storyVisibleSql(VIEWER, Prisma.raw('x')).sql;
    expect(text).toContain('x.audience');
    expect(text).toContain('m."storyId" = x.id');
  });

  it('the feed ordering applies it to every live story', () => {
    const NOW = new Date('2026-10-20T12:00:00.000Z');
    const query = rankQuery(
      { identityId: VIEWER, userId: 'viewer-user' },
      NOW,
      NOW,
      null,
      10,
    );
    expect(query.sql).toContain('"StoryAudienceMember"');
    expect(query.values).toContain(VIEWER);
  });

  it('highlights take only stories for everyone', () => {
    expect(PUBLIC_STORY_WHERE).toEqual({
      audience: 'EVERYONE',
      campaignPausedAt: null,
    });
  });
});
