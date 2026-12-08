// First: its jest.mock calls must run before the modules they replace
// load (imports are lazy under jest-expo, a side-effect import is not)
import './verification.mocks';

import { formatFileMeta, formatSubmittedAt } from '../format';
import { verificationStateOf } from '../useCompanyVerification';
import { mine, request } from './verification.mocks';

describe('format', () => {
  it('writes the send time and the file line as in the design', () => {
    expect(formatSubmittedAt('2026-09-11T09:35:00')).toBe(
      '11 سبتمبر 09:35 صباحا',
    );
    expect(
      formatFileMeta('2024-10-15T10:00:00', 204800, 'application/pdf'),
    ).toBe('15 Oct, 2024 • 200 KB • PDF');
  });

  it('reads the state from the badge and the latest request', () => {
    expect(verificationStateOf(mine())).toBe('none');
    expect(verificationStateOf(mine({ request: request() }))).toBe('pending');
    expect(
      verificationStateOf(
        mine({ request: request({ status: 'CHANGES_REQUESTED' }) }),
      ),
    ).toBe('changes-requested');
    expect(
      verificationStateOf(
        mine({ isVerified: true, request: request({ status: 'APPROVED' }) }),
      ),
    ).toBe('verified');
  });

  // «تحديث البيانات»: the licence expires within 30 days
  it('a verified account renewing: due, then under review, then sent back', () => {
    const approved = request({ status: 'APPROVED' });
    expect(
      verificationStateOf(
        mine({ isVerified: true, renewalDue: true, request: approved }),
      ),
    ).toBe('renewal-due');
    // The badge stays while the renewal is reviewed
    expect(
      verificationStateOf(
        mine({ isVerified: true, request: request({ kind: 'RENEWAL' }) }),
      ),
    ).toBe('pending');
    expect(
      verificationStateOf(
        mine({
          isVerified: true,
          request: request({ kind: 'RENEWAL', status: 'CHANGES_REQUESTED' }),
        }),
      ),
    ).toBe('changes-requested');
  });
});
