import type { EnquiryType, SettingsPayload } from '../settings.types';

/** API input; Joi in validateSettings performs runtime validation for the full payload. */
export type SaveSettingsDto = Omit<
  SettingsPayload,
  'enquiryTypes' | 'contactInfo'
> & {
  contactInfo: Omit<SettingsPayload['contactInfo'], 'phone' | 'publicEmail'> &
    Partial<Pick<SettingsPayload['contactInfo'], 'phone' | 'publicEmail'>>;
  enquiryTypes: Array<
    Omit<EnquiryType, 'id' | 'slug'> & { id?: string; slug?: string }
  >;
};

/** Multipart payload is JSON encoded; JSON requests send SaveSettingsDto directly. */
export type SettingsSaveBodyDto = SaveSettingsDto | { payload: string };
