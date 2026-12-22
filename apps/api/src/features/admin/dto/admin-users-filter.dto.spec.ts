import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdminUsersFilterDto } from './admin-users-filter.dto';

const errors = async (query: Record<string, unknown>) =>
  (await validate(plainToInstance(AdminUsersFilterDto, query))).map(
    (e) => e.property,
  );

describe('AdminUsersFilterDto', () => {
  it('a page is at most 100 rows (a bigger list is the audited export)', async () => {
    expect(await errors({ limit: '100' })).toEqual([]);
    expect(await errors({ limit: '101' })).toEqual(['limit']);
    expect(await errors({ limit: '10000' })).toEqual(['limit']);
  });

  it('ids: up to 100 comma-separated ids, nothing else', async () => {
    expect(
      await errors({ ids: 'u-1,0f8b6d1e-1c2a-4b7e-9f00-123456789abc' }),
    ).toEqual([]);
    expect(
      await errors({
        ids: Array.from({ length: 101 }, (_, i) => `u${i}`).join(','),
      }),
    ).toEqual(['ids']);
    expect(await errors({ ids: "u-1' OR 1=1" })).toEqual(['ids']);
    expect(await errors({ ids: '' })).toEqual(['ids']);
  });
});
