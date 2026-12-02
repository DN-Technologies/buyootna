import { Module } from '@nestjs/common';
import { CompanyClientsController } from './company-clients.controller';
import { CompanyClientsService } from './company-clients.service';

/** «قائمة العملاء»: a company's private client book. */
@Module({
  controllers: [CompanyClientsController],
  providers: [CompanyClientsService],
  exports: [CompanyClientsService],
})
export class CompanyClientsModule {}
