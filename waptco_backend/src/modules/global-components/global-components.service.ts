import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service';
import { SOLUTION_KEYS } from '../solutions/solutions.defaults';
import { SolutionsService } from '../solutions/solutions.service';

function publicLogo(value: unknown): string | null {
  return typeof value === 'string' &&
    /^\/uploads\/settings\/[a-zA-Z0-9-]+\.(?:png|svg)$/i.test(value)
    ? value
    : null;
}

function publicSocial(value: unknown): string {
  if (typeof value !== 'string' || value !== value.trim()) return '';
  try {
    const url = new URL(value);
    return value.startsWith('https://') &&
      url.protocol === 'https:' &&
      url.hostname &&
      !url.username &&
      !url.password
      ? value
      : '';
  } catch {
    return '';
  }
}

@Injectable()
export class GlobalComponentsService {
  constructor(
    private readonly settings: SettingsService,
    private readonly solutions: SolutionsService,
  ) {}

  private async content() {
    const [settings, list] = await Promise.all([
      this.settings.publicSettings(),
      this.solutions.list(),
    ]);
    const solutions = SOLUTION_KEYS.map((key) => {
      const row = list.data.find((item) => item.key === key);
      if (!row)
        throw new ServiceUnavailableException(
          'Solutions initialization required',
        );
      return {
        key,
        anchor: `#${key}`,
        name: { en: row.name.en, ar: row.name.ar },
        menuLabel: { en: row.menuLabel.en, ar: row.menuLabel.ar },
      };
    });
    return { settings, solutions };
  }

  async header() {
    const { settings, solutions } = await this.content();
    return {
      branding: { logo: publicLogo(settings.branding.headerLogo) },
      solutions,
    };
  }

  async footer() {
    const { settings, solutions } = await this.content();
    const { tagline, enquiriesText, copyright } = settings.footer;
    const social = settings.socialLinks;
    return {
      branding: { logo: publicLogo(settings.branding.footerLogo) },
      content: {
        tagline: { en: tagline.en, ar: tagline.ar },
        enquiriesText: { en: enquiriesText.en, ar: enquiriesText.ar },
        copyright: { en: copyright.en, ar: copyright.ar },
      },
      socialLinks: {
        linkedin: publicSocial(social.linkedin),
        x: publicSocial(social.x),
        instagram: publicSocial(social.instagram),
        youtube: publicSocial(social.youtube),
        facebook: publicSocial(social.facebook),
      },
      solutions: solutions.map(({ key, anchor, name }) => ({
        key,
        anchor,
        name,
      })),
    };
  }
}
