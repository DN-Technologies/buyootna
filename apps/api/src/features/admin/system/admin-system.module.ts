import { Module } from '@nestjs/common';
import { TestingPortalModule } from '../../testing-portal/testing-portal.module';
import { AdminSystemController } from './admin-system.controller';
import { AdminSystemService } from './admin-system.service';

// Its own module: the testing portal imports AdminModule, so AdminModule
// can't import the testing portal's health checks back
@Module({
  imports: [TestingPortalModule],
  controllers: [AdminSystemController],
  providers: [AdminSystemService],
})
export class AdminSystemModule {}
