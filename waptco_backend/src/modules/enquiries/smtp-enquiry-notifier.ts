import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import { EnquiryNotifier } from './enquiry-integrations';
@Injectable()
export class SmtpEnquiryNotifier implements EnquiryNotifier {
  constructor(private readonly config: ConfigService) {}
  async send(recipients: string[], reference: string): Promise<void> {
    const smtp = this.config.get<string>('mail.smtpUrl');
    const from = this.config.get<string>('mail.from');
    const template = this.config.get<string>('mail.enquiryUrlTemplate');
    if (
      !smtp ||
      !from ||
      !template ||
      !template.includes('{reference}') ||
      !/^E[1-9]\d*$/.test(reference)
    )
      throw new ServiceUnavailableException(
        'Email transport is not configured',
      );
    const link = new URL(
      template.replaceAll('{reference}', encodeURIComponent(reference)),
    );
    if (
      link.protocol !== 'https:' &&
      !(
        link.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(link.hostname)
      )
    )
      throw new ServiceUnavailableException('Invalid enquiry URL');
    const smtpUrl = new URL(smtp);
    if (!['smtp:', 'smtps:'].includes(smtpUrl.protocol) || !smtpUrl.hostname)
      throw new ServiceUnavailableException('Invalid SMTP transport');
    const transport = nodemailer.createTransport({
      host: smtpUrl.hostname,
      port: smtpUrl.port
        ? Number(smtpUrl.port)
        : smtpUrl.protocol === 'smtps:'
          ? 465
          : 587,
      secure: smtpUrl.protocol === 'smtps:',
      requireTLS: true,
      auth: smtpUrl.username
        ? {
            user: decodeURIComponent(smtpUrl.username),
            pass: decodeURIComponent(smtpUrl.password),
          }
        : undefined,
    });
    try {
      await transport.sendMail({
        from,
        to: recipients,
        subject: 'New enquiry',
        text: `A new enquiry has been received.\n\n${link.toString()}\n`,
      });
    } finally {
      transport.close();
    }
  }
}
