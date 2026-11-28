import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { SubmitVerificationDto } from './company-verification.dto';

// QA: «رقم الرخصة» took one digit and 50+; owner: 5 to 10 digits
describe('SubmitVerificationDto.licenseNumber', () => {
  const errors = (licenseNumber?: string) =>
    validateSync(
      plainToInstance(SubmitVerificationDto, { licenseNumber }),
    ).flatMap((e) => Object.values(e.constraints ?? {}));

  it('takes 5 to 10 digits', () => {
    expect(errors('12345')).toEqual([]);
    expect(errors('6743963845')).toEqual([]);
  });

  it('refuses fewer than 5, more than 10, or anything but digits', () => {
    for (const bad of [
      '1',
      '1234',
      '12345678901',
      '1'.repeat(50),
      '12a45',
      '١٢٣٤٥',
    ]) {
      expect(errors(bad)).toEqual(['رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام']);
    }
  });

  it('may be left out (a resubmit sends only the fields sent back)', () => {
    expect(errors(undefined)).toEqual([]);
  });
});
