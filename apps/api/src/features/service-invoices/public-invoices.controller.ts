import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../../core/prisma/prisma.service';
import { INVOICE_INCLUDE, toPublicInvoiceView } from './service-invoice.view';

/**
 * The private invoice link a company sends a client outside the app
 * (buyootna.cloud/invoice/<code>, apps/web/landing). No sign-in: the code
 * (24 random bytes) is the key. Works while the invoice exists; a cancelled
 * one reads CANCELLED.
 */
@ApiTags('Service invoices')
@Controller('public/invoices')
export class PublicInvoicesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':token')
  @ApiOperation({ summary: 'An invoice by its private link code (no sign-in)' })
  async get(@Param('token') token: string) {
    // base64url, 32 characters for 24 bytes
    if (!/^[A-Za-z0-9_-]{32}$/.test(token))
      throw new NotFoundException('الفاتورة غير موجودة');
    const invoice = await this.prisma.companyInvoice.findUnique({
      where: { publicToken: token },
      include: INVOICE_INCLUDE,
    });
    if (!invoice) throw new NotFoundException('الفاتورة غير موجودة');
    return toPublicInvoiceView(invoice);
  }
}
