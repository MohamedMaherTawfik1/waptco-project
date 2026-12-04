jest.mock('@nestjs/typeorm', () => ({ InjectRepository: () => () => undefined }));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { SettingsService } from './settings.service';

it('selects only contact info and enquiry types without notification recipients', async () => {
  const builder = { select: jest.fn(), addSelect: jest.fn(), where: jest.fn(), getRawOne: jest.fn(async () => ({ contactInfo: '{"phone":"123"}', enquiryTypes: '[{"slug":"custom"}]' })) };
  builder.select.mockReturnValue(builder); builder.addSelect.mockReturnValue(builder); builder.where.mockReturnValue(builder);
  const service = new SettingsService({ createQueryBuilder: () => builder } as any, {} as any, {} as any);
  expect(await service.publicContactSettings()).toEqual({ contactInfo: { phone: '123' }, enquiryTypes: [{ slug: 'custom' }] });
  expect(builder.select).toHaveBeenCalledWith("JSON_EXTRACT(settings.payload, '$.contactInfo')", 'contactInfo');
  expect(builder.addSelect).toHaveBeenCalledWith("JSON_EXTRACT(settings.payload, '$.enquiryTypes')", 'enquiryTypes');
  expect(JSON.stringify(builder.select.mock.calls) + JSON.stringify(builder.addSelect.mock.calls)).not.toContain('notifications');
});
