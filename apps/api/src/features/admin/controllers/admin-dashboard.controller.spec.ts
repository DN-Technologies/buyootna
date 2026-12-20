import { Role } from '@prisma/client';
import type { Response } from 'express';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { AdminDashboardController } from './admin-dashboard.controller';
import { setupAdminControllers } from './admin.controller.harness';

describe('AdminDashboardController', () => {
  const harness = setupAdminControllers();
  let controller: AdminDashboardController;
  let adminService: typeof harness.adminService;
  beforeEach(() => {
    controller = harness.get(AdminDashboardController);
    adminService = harness.adminService;
  });

  it('exportUsers should set headers and return CSV string, audited for the admin', async () => {
    adminService.exportUsersCsvAudited.mockResolvedValue('csv-content');
    const mockSetHeader = jest.fn();
    const mockRes = {
      setHeader: mockSetHeader,
    } as unknown as Response;

    const result = await controller.exportUsers(
      { userId: 'admin-1' } as RequestUser,
      { role: Role.INDIVIDUAL },
      mockRes,
    );

    expect(adminService.exportUsersCsvAudited).toHaveBeenCalledWith(
      { role: Role.INDIVIDUAL },
      'admin-1',
    );
    expect(mockSetHeader).toHaveBeenCalledWith(
      'Content-Type',
      'text/csv; charset=utf-8',
    );
    expect(mockSetHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="buyootna-users.csv"',
    );
    expect(result).toBe('csv-content');
  });
});
