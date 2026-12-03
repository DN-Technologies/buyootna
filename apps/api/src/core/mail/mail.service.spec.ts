import { MailService } from './mail.service';

describe('MailService recipients by environment', () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  const withResend = () => {
    process.env.RESEND_API_KEY = 're_test';
    const service = new MailService();
    const send = jest
      .fn()
      .mockResolvedValue({ data: { id: '1' }, error: null });
    Object.assign(service as unknown as Record<string, unknown>, {
      resendClient: { emails: { send } },
    });
    return { service, send };
  };

  it('production emails everyone', async () => {
    delete process.env.APP_ENV;
    const { service, send } = withResend();
    await service.sendMail({
      to: 'client@example.com',
      subject: 's',
      html: 'h',
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'client@example.com' }),
    );
  });

  it('the development server emails only MESSAGING_ALLOWLIST', async () => {
    process.env.APP_ENV = 'development';
    process.env.MESSAGING_ALLOWLIST = 'qa@buyootna.com';
    const { service, send } = withResend();

    await expect(
      service.sendMail({ to: 'client@example.com', subject: 's', html: 'h' }),
    ).resolves.toEqual({ success: true });
    expect(send).not.toHaveBeenCalled();

    await service.sendMail({
      to: ['client@example.com', 'QA@buyootna.com'],
      subject: 's',
      html: 'h',
    });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: ['QA@buyootna.com'] }),
    );
  });
});
