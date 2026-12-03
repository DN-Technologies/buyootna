import { Controller, Get, HttpCode, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { appEnv } from '../environment/app-env';
import { PrismaService } from '../prisma/prisma.service';

export interface HealthBody {
  status: 'ok' | 'degraded';
  environment: string;
  commit: string | null;
  database: 'up' | 'down';
}

/**
 * Public liveness check for deploys and uptime monitors: is this the
 * expected build, and can it reach its database. Nothing private: the
 * detailed check (S3, email, SMS, migrations) stays behind the testing
 * portal's sign-in (testing-portal/health).
 */
@ApiTags('App')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'Liveness: build commit and database reachability' })
  async check(@Res({ passthrough: true }) res: Response): Promise<HealthBody> {
    let database: HealthBody['database'] = 'up';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'down';
    }
    // A deploy check must fail when the database is unreachable
    if (database === 'down') res.status(503);
    res.setHeader('Cache-Control', 'no-store');
    return {
      status: database === 'up' ? 'ok' : 'degraded',
      environment: appEnv(),
      commit: process.env.GIT_SHA || null,
      database,
    };
  }
}
