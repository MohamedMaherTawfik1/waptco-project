import { ServiceUnavailableException } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
export const ENQUIRY_SETTINGS = Symbol('ENQUIRY_SETTINGS');
export const ENQUIRY_NOTIFIER = Symbol('ENQUIRY_NOTIFIER');
// Settings must verify type against its configured catalogue and return approved recipients.
export interface EnquirySettings {
  resolve(
    type: string,
    manager?: EntityManager,
  ): Promise<{
    allowed: boolean;
    recipients: string[];
    typeId?: string;
    typeName?: { en: string; ar: string };
  }>;
}
export interface EnquiryNotifier {
  send(recipients: string[], reference: string): Promise<void>;
}
export class UnconfiguredEnquirySettings implements EnquirySettings {
  resolve(): Promise<never> {
    throw new ServiceUnavailableException(
      'Enquiry settings are not configured',
    );
  }
}
export class UnconfiguredEnquiryNotifier implements EnquiryNotifier {
  send(): Promise<void> {
    return Promise.resolve();
  }
}
