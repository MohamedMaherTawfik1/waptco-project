export type Localized = { en: string; ar: string };
export type EnquiryType = {
  id: string;
  slug: string;
  name: Localized;
  description: Localized;
};
export type Branding = {
  headerLogo: string | null;
  footerLogo: string | null;
  favicon: string | null;
  defaultShareImage: string | null;
};
export type SettingsPayload = {
  branding: Branding;
  contactInfo: {
    headOffice: Localized;
    businessHours: Localized;
    phone: string;
    publicEmail: string;
    mapLink: string;
  };
  socialLinks: {
    linkedin: string;
    x: string;
    instagram: string;
    youtube: string;
    facebook: string;
  };
  footer: {
    tagline: Localized;
    enquiriesText: Localized;
    copyright: Localized;
  };
  enquiryTypes: EnquiryType[];
  notifications: { emails: string[] };
};
const local = (en: string): Localized => ({ en, ar: '' });
export const defaultSettings = (): SettingsPayload => ({
  branding: {
    headerLogo: null,
    footerLogo: null,
    favicon: null,
    defaultShareImage: null,
  },
  contactInfo: {
    headOffice: local('Jubail Industrial Area, Saudi Arabia'),
    businessHours: local('Sun – Thu: 8AM – 6PM AST (GMT+3)'),
    phone: '',
    publicEmail: '',
    mapLink: '',
  },
  socialLinks: {
    linkedin: 'https://www.linkedin.com/company/waptco',
    x: 'https://x.com/waptco',
    instagram: '',
    youtube: '',
    facebook: '',
  },
  footer: {
    tagline: local(
      'WAPTCO — Water & Process Technologies Company. Water Treatment Technologies | Treatment Chemicals | Technical Support.',
    ),
    enquiriesText: local(
      'For product documentation, technical consultation or project assessment, please submit an enquiry.',
    ),
    copyright: local(
      '© {year} Water & Process Technologies Company. A Tamimi Energy company.',
    ),
  },
  enquiryTypes: [
    {
      id: '00000000-0000-4000-8000-000000000001',
      slug: 'water-treatment-technologies',
      name: local('Water Treatment Technologies'),
      description: local('Access to technologies for your application'),
    },
    {
      id: '00000000-0000-4000-8000-000000000002',
      slug: 'treatment-chemical-supply',
      name: local('Treatment Chemical Supply'),
      description: local('Industrial and specialty treatment chemicals'),
    },
    {
      id: '00000000-0000-4000-8000-000000000003',
      slug: 'technical-support',
      name: local('Technical Support'),
      description: local('Product and technology enquiries'),
    },
    {
      id: '00000000-0000-4000-8000-000000000004',
      slug: 'general-enquiry',
      name: local('General Enquiry'),
      description: local('Anything else about WAPTCO'),
    },
  ],
  notifications: { emails: ['enquiries@waptco.com.sa'] },
});
