import { act, cleanup, render } from '@testing-library/react-native';

import { companyRequestsService } from '@/shared/api/companyRequests.service';

import { useQuoteRequestForm } from '../useQuoteRequestForm';

jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('@/shared/api/companyRequests.service', () => ({
  companyRequestsService: { create: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const hookRef = {
  current: null as unknown as ReturnType<typeof useQuoteRequestForm>,
};
const onSent = jest.fn();

// What the sheet is opened with (each test may change it)
let mockServices = [{ id: 's1', title: 'تشطيب' }];
let mockCatalogFallback = false;
let mockSpecialty: string | null = null;
let mockPreselect: { serviceId: string; at: number } | null = null;

function Harness() {
  hookRef.current = useQuoteRequestForm({
    companyName: 'شركة أركان',
    services: mockServices,
    catalogFallback: mockCatalogFallback,
    companySpecialty: mockSpecialty,
    targetIdentityId: 'company-1',
    preselect: mockPreselect,
    onSent,
  });
  return null;
}

const fill = async () => {
  await act(async () => {
    hookRef.current.setServiceId('s1');
    hookRef.current.govArea.setGovernorateId('hawally');
    hookRef.current.govArea.setAreaId('hawally_2');
    hookRef.current.setDescription('تفاصيل');
  });
};

describe('useQuoteRequestForm (company profile sheet)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockServices = [{ id: 's1', title: 'تشطيب' }];
    mockCatalogFallback = false;
    mockSpecialty = null;
    mockPreselect = null;
  });
  afterEach(() => cleanup());

  // QA: the sheet showed a made-up list (الأثاث / شبكات نت / ديكورات
  // وتصميم) and, from the companies list, sent the request to nobody
  it("offers the company's own request types and sends to it, with the type's specialty", async () => {
    mockServices = [{ id: 'svc-1', title: 'مخططات تنفيذية' }];
    (companyRequestsService.create as jest.Mock).mockResolvedValue({});
    await render(<Harness />);

    expect(hookRef.current.usesCatalog).toBe(false);
    expect(hookRef.current.serviceOptions).toEqual([
      { id: 'svc-1', label: 'مخططات تنفيذية' },
    ]);

    await act(async () => {
      hookRef.current.setServiceId('svc-1');
      hookRef.current.govArea.setGovernorateId('hawally');
      hookRef.current.govArea.setAreaId('hawally_2');
      hookRef.current.setDescription('تفاصيل');
    });
    await act(async () => {
      await hookRef.current.submit();
    });

    expect(companyRequestsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'مخططات تنفيذية',
        category: 'مكتب هندسي',
        targetIdentityId: 'company-1',
      }),
    );
  });

  it('a company with no services yet: the catalogue, specialty first', async () => {
    mockServices = [];
    mockCatalogFallback = true;
    (companyRequestsService.create as jest.Mock).mockResolvedValue({});
    await render(<Harness />);

    expect(hookRef.current.usesCatalog).toBe(true);
    expect(hookRef.current.serviceOptions).toEqual([]);
    expect(hookRef.current.specialtyOptions.length).toBeGreaterThan(0);

    await act(async () => {
      hookRef.current.govArea.setGovernorateId('hawally');
      hookRef.current.govArea.setAreaId('hawally_2');
      hookRef.current.setDescription('تفاصيل');
    });
    // No specialty: not sent
    await act(async () => {
      await hookRef.current.submit();
    });
    expect(companyRequestsService.create).not.toHaveBeenCalled();

    await act(async () => {
      hookRef.current.setSpecialtyId('مكتب هندسي');
    });
    expect(hookRef.current.serviceOptions.map((o) => o.label)).toContain(
      'تصميم الواجهات',
    );
    await act(async () => {
      hookRef.current.setServiceId('تصميم الواجهات');
    });
    await act(async () => {
      await hookRef.current.submit();
    });
    expect(companyRequestsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'تصميم الواجهات',
        category: 'مكتب هندسي',
      }),
    );
  });

  it('an office with no services offers «اخرى», never made-up types', async () => {
    mockServices = [];
    await render(<Harness />);
    expect(hookRef.current.serviceOptions).toEqual([
      { id: 'اخرى', label: 'اخرى' },
    ]);
  });

  it('sends once and empties the form', async () => {
    (companyRequestsService.create as jest.Mock).mockResolvedValue({});
    await render(<Harness />);
    await fill();

    await act(async () => {
      await hookRef.current.submit();
    });

    expect(companyRequestsService.create).toHaveBeenCalledTimes(1);
    // Where it's for: المحافظة - المنطقة, with no map pin
    const sent = (companyRequestsService.create as jest.Mock).mock.calls[0][0];
    expect(sent.location).toBe('حولي - السالمية');
    expect(sent.latitude).toBeUndefined();
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(hookRef.current.serviceId).toBe('');
    expect(hookRef.current.govArea.areaId).toBe('');
    expect(hookRef.current.description).toBe('');
  });

  it('sends once when the button is tapped twice quickly', async () => {
    let resolveCreate: (v: unknown) => void = () => undefined;
    (companyRequestsService.create as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );
    await render(<Harness />);
    await fill();

    await act(async () => {
      const first = hookRef.current.submit();
      const second = hookRef.current.submit();
      resolveCreate({});
      await Promise.all([first, second]);
    });

    expect(companyRequestsService.create).toHaveBeenCalledTimes(1);
  });

  it('a new governorate clears the area, and both are needed to send', async () => {
    await render(<Harness />);
    await fill();
    await act(async () => {
      hookRef.current.govArea.setGovernorateId('capital');
    });
    expect(hookRef.current.govArea.areaId).toBe('');

    await act(async () => {
      await hookRef.current.submit();
    });
    expect(companyRequestsService.create).not.toHaveBeenCalled();
  });

  // The company's «التخصص» (sign-up) shows fixed; with no services its
  // types are offered, and it is the request's category
  it("shows the company's specialty fixed and offers its types", async () => {
    mockServices = [];
    mockCatalogFallback = true;
    mockSpecialty = 'مقاول عام';
    (companyRequestsService.create as jest.Mock).mockResolvedValue({});
    await render(<Harness />);

    expect(hookRef.current.fixedSpecialty).toBe('مقاول عام');
    expect(hookRef.current.specialtyOptions).toEqual([
      { id: 'مقاول عام', label: 'مقاول عام' },
    ]);
    await act(async () => hookRef.current.setSpecialtyId('مكتب هندسي'));
    expect(hookRef.current.specialtyId).toBe('مقاول عام');

    const type = hookRef.current.serviceOptions[0];
    expect(type).toBeTruthy();
    await act(async () => {
      hookRef.current.setServiceId(type.id);
      hookRef.current.govArea.setGovernorateId('hawally');
      hookRef.current.govArea.setAreaId('hawally_2');
      hookRef.current.setDescription('تفاصيل');
    });
    await act(async () => {
      await hookRef.current.submit();
    });

    expect(companyRequestsService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: type.id,
        category: 'مقاول عام',
        targetIdentityId: 'company-1',
      }),
    );
  });

  it('with its own services, still sends under its specialty', async () => {
    mockServices = [{ id: 'svc-1', title: 'مخططات تنفيذية' }];
    mockSpecialty = 'مقاول عام';
    (companyRequestsService.create as jest.Mock).mockResolvedValue({});
    await render(<Harness />);

    expect(hookRef.current.serviceOptions).toEqual([
      { id: 'svc-1', label: 'مخططات تنفيذية' },
    ]);
    await act(async () => {
      hookRef.current.setServiceId('svc-1');
      hookRef.current.govArea.setGovernorateId('hawally');
      hookRef.current.govArea.setAreaId('hawally_2');
      hookRef.current.setDescription('تفاصيل');
    });
    await act(async () => {
      await hookRef.current.submit();
    });
    expect(companyRequestsService.create).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'مقاول عام' }),
    );
  });

  // QA: «التشطيب» offered one type (the company's «تنظيف المنازل»); the
  // file lists ten
  describe('a company with services: the catalogue\'s types', () => {
    const FINISHING = [
      'تشطيب شقة',
      'تشطيب فيلا أو قسيمة',
      'تشطيب عمارة استثمارية',
      'تشطيب محل أو مكتب تجاري',
      'تشطيب تسليم مفتاح',
      'تجديد غرفة',
      'تشطيب جزئي — صبغ فقط',
      'تشطيب جزئي — أرضيات فقط',
      'تشطيب جزئي — مطبخ فقط',
      'تشطيب جزئي — حمام فقط',
    ];
    beforeEach(() => {
      mockCatalogFallback = true;
      mockSpecialty = 'التشطيب';
      mockServices = [{ id: 'svc-1', title: 'تنظيف المنازل' }];
    });

    it("التشطيب lists all its types, the company's own service, then «اخرى»", async () => {
      await render(<Harness />);
      expect(hookRef.current.specialtyId).toBe('التشطيب');
      expect(hookRef.current.specialtyLocked).toBe(true);
      expect(hookRef.current.serviceOptions.map((o) => o.label)).toEqual([
        ...FINISHING,
        'تنظيف المنازل',
        'اخرى',
      ]);
    });

    it('sends the chosen type under the specialty', async () => {
      (companyRequestsService.create as jest.Mock).mockResolvedValue({});
      await render(<Harness />);
      await act(async () => {
        hookRef.current.setServiceId('تشطيب تسليم مفتاح');
        hookRef.current.govArea.setGovernorateId('hawally');
        hookRef.current.govArea.setAreaId('hawally_2');
        hookRef.current.setDescription('تفاصيل');
      });
      await act(async () => {
        await hookRef.current.submit();
      });
      expect(companyRequestsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'تشطيب تسليم مفتاح',
          category: 'التشطيب',
          targetIdentityId: 'company-1',
        }),
      );
    });

    it("offers each of its specialties, and only those", async () => {
      mockServices = [{ id: 'svc-1', title: 'تصميم الواجهات' }];
      await render(<Harness />);
      expect(hookRef.current.specialtyLocked).toBe(false);
      expect(hookRef.current.specialtyOptions.map((o) => o.id)).toEqual([
        'التشطيب',
        'مكتب هندسي',
      ]);
      await act(async () => hookRef.current.setSpecialtyId('مكتب هندسي'));
      expect(hookRef.current.serviceOptions.map((o) => o.label)).toContain(
        'تصميم الواجهات',
      );
      await act(async () => hookRef.current.setSpecialtyId('التنظيف'));
      expect(hookRef.current.specialtyId).toBe('مكتب هندسي');
    });

    it('a service card starts on that type, under its specialty', async () => {
      mockServices = [{ id: 'svc-1', title: 'تصميم الواجهات' }];
      mockPreselect = { serviceId: 'svc-1', at: 1 };
      await render(<Harness />);
      expect(hookRef.current.specialtyId).toBe('مكتب هندسي');
      expect(hookRef.current.serviceId).toBe('تصميم الواجهات');
    });
  });

  // Owner: a service tapped on the profile is the request type
  describe('opened from a service card', () => {
    beforeEach(() => {
      mockServices = [
        { id: 's1', title: 'تشطيب' },
        { id: 's2', title: 'تصميم الواجهات' },
      ];
    });

    it('starts on that service, and the customer can change it', async () => {
      mockPreselect = { serviceId: 's2', at: 1 };
      await render(<Harness />);
      expect(hookRef.current.serviceId).toBe('s2');
      await act(async () => hookRef.current.setServiceId('s1'));
      expect(hookRef.current.serviceId).toBe('s1');
    });

    it('picks it again after the sheet was closed', async () => {
      mockPreselect = { serviceId: 's2', at: 1 };
      const screen = await render(<Harness />);
      await act(async () => hookRef.current.reset());
      expect(hookRef.current.serviceId).toBe('');
      mockPreselect = { serviceId: 's2', at: 2 };
      await screen.rerender(<Harness />);
      expect(hookRef.current.serviceId).toBe('s2');
    });

    it("ignores a service the company doesn't have", async () => {
      mockPreselect = { serviceId: 'gone', at: 1 };
      await render(<Harness />);
      expect(hookRef.current.serviceId).toBe('');
    });
  });
});
