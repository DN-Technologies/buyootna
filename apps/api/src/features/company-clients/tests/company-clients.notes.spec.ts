import { BadRequestException, NotFoundException } from '@nestjs/common';

import { clientsHarness, entry } from './company-clients.harness';

describe('CompanyClientsService: notes', () => {
  const { prisma, service } = clientsHarness();

  describe('notes', () => {
    it('adds a note, about one of the client’s requests only', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(
        entry({ clientIdentityId: 'p-a' }),
      );
      prisma.companyRequest.findFirst.mockResolvedValueOnce({ id: 'req-1' });
      await service.addNote('co-1', 'cc-1', {
        title: 'طلب جديد',
        body: 'تفاصيل',
        requestId: 'req-1',
      });
      expect(prisma.companyClientNote.create).toHaveBeenCalledWith({
        data: {
          companyClientId: 'cc-1',
          title: 'طلب جديد',
          body: 'تفاصيل',
          requestId: 'req-1',
        },
      });

      prisma.companyRequest.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.addNote('co-1', 'cc-1', {
          title: 'x',
          body: 'y',
          requestId: 'req-other',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("can't touch a note of another client", async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      prisma.companyClientNote.findFirst.mockResolvedValue(null);
      await expect(
        service.removeNote('co-1', 'cc-1', 'n-x'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
