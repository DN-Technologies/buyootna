import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import {
  argOf,
  clientsHarness,
  entry,
  persona,
} from './company-clients.harness';

describe('CompanyClientsService: adding a client and the row menu', () => {
  const { prisma, service } = clientsHarness();

  describe('add', () => {
    it('adds a persona the company dealt with', async () => {
      prisma.companyRequest.findMany.mockResolvedValueOnce([
        { clientIdentityId: 'p-a' },
      ]);
      prisma.companyInvoice.findMany.mockResolvedValueOnce([]);
      prisma.identity.findFirst.mockResolvedValue(persona('p-a', 'أحمد'));
      prisma.companyClient.create.mockResolvedValue({ id: 'new' });
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'new',
          clientIdentityId: 'p-a',
          clientIdentity: persona('p-a', 'أحمد'),
        }),
      ]);
      const row = await service.add('co-1', { identityId: 'p-a' });
      expect(prisma.companyClient.create).toHaveBeenCalledWith({
        data: {
          companyIdentityId: 'co-1',
          clientIdentityId: 'p-a',
          name: 'أحمد',
        },
      });
      expect(row).toMatchObject({ id: 'new', name: 'أحمد', status: 'ACTIVE' });
    });

    it('refuses a persona it never dealt with', async () => {
      await expect(
        service.add('co-1', { identityId: 'stranger' }),
      ).rejects.toThrow('يمكن إضافة العملاء الذين تعاملت معهم فقط');
    });

    it('adds a persona that is one of its leads (Business Stories C4)', async () => {
      prisma.lead.count.mockResolvedValue(1);
      prisma.identity.findFirst.mockResolvedValue(persona('p-l', 'ليلى'));
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'new',
          clientIdentityId: 'p-l',
          clientIdentity: persona('p-l', 'ليلى'),
        }),
      ]);
      await service.add('co-1', { identityId: 'p-l' });
      expect(prisma.lead.count).toHaveBeenCalledWith({
        where: { businessIdentityId: 'co-1', customerIdentityId: 'p-l' },
      });
      expect(prisma.companyClient.create).toHaveBeenCalledWith({
        data: {
          companyIdentityId: 'co-1',
          clientIdentityId: 'p-l',
          name: 'ليلى',
        },
      });
    });

    it('adds a customer sharing their searches with it (Business Stories D1)', async () => {
      prisma.preferenceShare.count.mockResolvedValue(1);
      prisma.identity.findFirst.mockResolvedValue(persona('p-s', 'سارة'));
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'new',
          clientIdentityId: 'p-s',
          clientIdentity: persona('p-s', 'سارة'),
        }),
      ]);
      await service.add('co-1', { identityId: 'p-s' });
      expect(prisma.preferenceShare.count).toHaveBeenCalledWith({
        where: {
          businessIdentityId: 'co-1',
          customerIdentityId: 'p-s',
          revokedAt: null,
        },
      });
      expect(prisma.companyClient.create).toHaveBeenCalled();
    });

    it('refuses a persona already in the list', async () => {
      prisma.companyRequest.findMany.mockResolvedValueOnce([
        { clientIdentityId: 'p-a' },
      ]);
      prisma.identity.findFirst.mockResolvedValue(persona('p-a', 'أحمد'));
      prisma.companyClient.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('dup', {
          code: 'P2002',
          clientVersion: 'x',
        }),
      );
      await expect(
        service.add('co-1', { identityId: 'p-a' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('adds an outside client «خارج التطبيق» with a phone or email, once', async () => {
      prisma.companyClient.findFirst.mockResolvedValueOnce(null);
      prisma.companyClient.create.mockResolvedValue({ id: 'ext' });
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'ext',
          name: 'ابراهيم',
          phone: '99887766',
          status: 'EXTERNAL',
        }),
      ]);
      await service.add('co-1', { name: 'ابراهيم', phone: '99887766' });
      expect(
        argOf<{ data: unknown }>(prisma.companyClient.create).data,
      ).toMatchObject({
        name: 'ابراهيم',
        phone: '99887766',
        status: 'EXTERNAL',
      });

      prisma.companyClient.findFirst.mockResolvedValueOnce({ id: 'ext' });
      await expect(
        service.add('co-1', { name: 'ابراهيم', phone: '99887766' }),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(service.add('co-1', { name: 'ابراهيم' })).rejects.toThrow(
        'أدخل رقم الهاتف أو البريد الالكتروني',
      );
      await expect(
        service.add('co-1', { name: 'ابراهيم', email: 'bad' }),
      ).rejects.toThrow('البريد الالكتروني غير صحيح');
    });
  });

  describe('privacy and the row menu', () => {
    it("another company's entry reads as not found", async () => {
      prisma.companyClient.findFirst.mockResolvedValue(null);
      await expect(
        service.update('co-1', 'cc-x', { pinned: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.remove('co-1', 'cc-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.get('co-1', 'cc-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('sets the internal name, colour, status and pin; empty name clears it', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      prisma.companyClient.findMany.mockResolvedValue([entry({})]);
      await service.update('co-1', 'cc-1', {
        internalName: 'محمد مشروع السالمية',
        color: '#D12121',
        status: 'FEATURED',
        pinned: true,
      });
      const { data } = argOf<{ data: Record<string, unknown> }>(
        prisma.companyClient.update,
      );
      expect(data).toMatchObject({
        internalName: 'محمد مشروع السالمية',
        color: '#D12121',
        status: 'FEATURED',
      });
      expect(data.pinnedAt).toBeInstanceOf(Date);

      await service.update('co-1', 'cc-1', { internalName: '', pinned: false });
      expect(
        argOf<{ data: unknown }>(prisma.companyClient.update, 1).data,
      ).toEqual({
        internalName: null,
        pinnedAt: null,
      });
    });

    it('removing deletes only the entry (notes cascade; invoices stay by SetNull)', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      await service.remove('co-1', 'cc-1');
      expect(prisma.companyClient.delete).toHaveBeenCalledWith({
        where: { id: 'cc-1' },
      });
    });
  });
});
