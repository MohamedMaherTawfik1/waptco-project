jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: () => ({ sendMail: mockSend, close: () => undefined }),
  },
}));
import { ConfigService } from '@nestjs/config';
import { SmtpEnquiryNotifier } from './smtp-enquiry-notifier';
const mockSend = jest.fn(() => Promise.resolve());
describe('SMTP enquiry notification', () => {
  it('sends only a generic English notification with the configured details link', async () => {
    const values: Record<string, string> = {
      'mail.smtpUrl': 'smtps://fake.example.test:465',
      'mail.from': 'sender@example.test',
      'mail.enquiryUrlTemplate':
        'https://cms.example.test/dashboard/enquiries/view/?id={reference}',
    };
    const service = new SmtpEnquiryNotifier({
      get: (key: string) => values[key],
    } as unknown as ConfigService);
    await service.send(['receiver@example.test'], 'E1006');
    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'New enquiry',
        text: 'A new enquiry has been received.\n\nhttps://cms.example.test/dashboard/enquiries/view/?id=E1006\n',
      }),
    );
    const message = JSON.stringify(mockSend.mock.calls);
    expect(message).not.toContain('Private Name');
    expect(message).not.toContain('Private message');
  });
});
