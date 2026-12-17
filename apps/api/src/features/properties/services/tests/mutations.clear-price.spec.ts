import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CreatePropertyDto } from '../../dto/create-property.dto';
import { setupMutationsService } from './mutations.harness';

// Ministry of Commerce, December 2024: an advertised price is clear and
// fixed -- no «حد» / «سوم» / «مراجعة», and companies and offices give one
describe('PropertiesMutationsService clear price', () => {
  const h = setupMutationsService();
  const OFFICE = 'office-1';

  const as = (type: string) =>
    h.identity.findUnique.mockResolvedValue({
      type,
      companyData: type === 'COMPANY' ? { status: 'APPROVED' } : null,
      officeData: type === 'OFFICE' ? { status: 'APPROVED' } : null,
    });
  const ad = (over: Record<string, unknown>) =>
    ({
      images: [],
      type: 'RENT',
      category: 'APARTMENT',
      price: 450,
      description: 'شقة ثلاث غرف',
      isDraft: false,
      ...over,
    }) as unknown as CreatePropertyDto;

  beforeEach(() => {
    as('OFFICE');
    h.property.create.mockResolvedValue({ id: 'p1', status: 'ACTIVE' });
  });

  it('refuses an ad that qualifies its price, before spending anything', async () => {
    await expect(
      h.service.create(OFFICE, ad({ description: 'السعر على السوم' })),
    ).rejects.toMatchObject({ response: { code: 'PRICE_NOT_CLEAR' } });
    expect(h.quotaService.resolvePublishQuota).not.toHaveBeenCalled();
    expect(h.property.create).not.toHaveBeenCalled();
  });

  it("refuses an office's rent ad with no price", async () => {
    await expect(
      h.service.create(OFFICE, ad({ price: undefined })),
    ).rejects.toMatchObject({ response: { code: 'PRICE_REQUIRED' } });
  });

  it('lets an individual owner advertise without a price, and an exchange ad', async () => {
    as('INDIVIDUAL');
    await expect(
      h.service.create('person-1', ad({ price: undefined, isOwner: true })),
    ).resolves.toBeDefined();
    as('OFFICE');
    await expect(
      h.service.create(OFFICE, ad({ type: 'EXCHANGE', price: undefined })),
    ).resolves.toBeDefined();
  });

  it('lets a draft hold anything until it goes live', async () => {
    h.property.create.mockResolvedValue({ id: 'd1', status: 'DRAFT' });
    await expect(
      h.service.create(
        OFFICE,
        ad({
          isDraft: true,
          price: undefined,
          description: 'السعر حد 120 ألف',
        }),
      ),
    ).resolves.toBeDefined();
  });

  it('refuses publishing a draft or republishing an ad that breaks the rule', async () => {
    h.owned('DRAFT', { type: 'SALE', price: 0, description: 'شقة' }, OFFICE);
    await expect(
      h.service.update(OFFICE, 'prop-1', { isDraft: false }),
    ).rejects.toMatchObject({ response: { code: 'PRICE_REQUIRED' } });

    h.owned(
      'EXPIRED',
      { type: 'SALE', price: 90000, description: 'السعر مراجعة 90 ألف' },
      OFFICE,
    );
    await expect(h.service.renew(OFFICE, 'prop-1')).rejects.toMatchObject({
      response: { code: 'PRICE_NOT_CLEAR' },
    });
  });

  // Business Stories B5
  describe('the price history', () => {
    const live = { type: 'SALE', price: 90000, description: 'شقة' };

    it('an edit of a live ad hands over what it was and what it is', async () => {
      h.owned('ACTIVE', live, OFFICE);
      const after = { id: 'prop-1', status: 'ACTIVE', type: 'SALE', price: 80 };
      h.property.update.mockResolvedValue(after);
      await h.service.update(OFFICE, 'prop-1', { price: 80 });
      expect(h.priceHistory.record).toHaveBeenCalledWith(
        OFFICE,
        'prop-1',
        expect.objectContaining({ type: 'SALE', price: 90000 }),
        after,
      );
    });

    it.each(['DRAFT', 'EXPIRED'])(
      'not of a %s one: nobody saw that price',
      async (status) => {
        h.owned(status, live, OFFICE);
        await h.service.update(OFFICE, 'prop-1', { price: 80 });
        expect(h.priceHistory.record).not.toHaveBeenCalled();
      },
    );
  });

  // QA: «سعر غير معلن» on an edit was ignored; the ad kept its old price
  describe('an edit to «سعر غير معلن»', () => {
    it("clears the price and the income of an individual's ad", async () => {
      as('INDIVIDUAL');
      h.owned(
        'ACTIVE',
        { type: 'SALE', price: 650000, propertyIncome: 900 },
        'person-1',
      );
      h.property.update.mockResolvedValue({ id: 'prop-1', status: 'ACTIVE' });

      await h.service.update('person-1', 'prop-1', {
        price: null,
        propertyIncome: null,
      });

      const data = (
        h.property.update.mock.calls[0] as [{ data: Record<string, unknown> }]
      )[0].data;
      expect(data.price).toBeNull();
      expect(data.propertyIncome).toBeNull();
    });

    it("still refuses it on an office's sale ad (a price is required)", async () => {
      h.owned(
        'ACTIVE',
        { type: 'SALE', price: 90000, description: 'شقة' },
        OFFICE,
      );
      await expect(
        h.service.update(OFFICE, 'prop-1', { price: null }),
      ).rejects.toMatchObject({ response: { code: 'PRICE_REQUIRED' } });
    });

    it('the request keeps null (it clears), and numbers stay numbers', async () => {
      const dto = plainToInstance(CreatePropertyDto, {
        ...ad({}),
        type: 'SALE',
        price: null,
        propertyIncome: null,
      });
      expect(dto.price).toBeNull();
      expect(dto.propertyIncome).toBeNull();
      expect(
        (await validate(dto)).filter((e) => e.property === 'price'),
      ).toEqual([]);

      const priced = plainToInstance(CreatePropertyDto, {
        ...ad({}),
        price: '450',
      });
      expect(priced.price).toBe(450);
    });
  });
});
