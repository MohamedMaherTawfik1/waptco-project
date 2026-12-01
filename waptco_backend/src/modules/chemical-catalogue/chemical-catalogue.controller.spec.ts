jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
import { AuthenticatedRequest } from '../auth/auth.guards';
import { ChemicalCatalogueController } from './chemical-catalogue.controller';
import { ChemicalCatalogueService } from './chemical-catalogue.service';
const controller = new ChemicalCatalogueController({
  save: jest.fn(),
} as unknown as ChemicalCatalogueService);
const req = {
  authSession: { admin: { id: 'admin' } },
} as unknown as AuthenticatedRequest;
describe('Chemical catalogue request validation', () => {
  it('returns named validation paths for bad input', async () => {
    await expect(
      controller.add(
        {
          category: { en: 'Name', ar: 'اسم' },
          families: [],
          availability: 'bad',
          order: 1,
        },
        req,
      ),
    ).rejects.toMatchObject({
      fields: {
        families: ['Add at least 1 item.'],
        availability: ['Please select an option.'],
      },
    });
    await expect(
      controller.add(
        {
          category: { en: 'Name', ar: 'اسم' },
          families: [{ en: 'A', ar: 123 }],
          availability: 'In stock',
          order: 1,
        },
        req,
      ),
    ).rejects.toMatchObject({
      fields: { 'families.0.ar': expect.any(Array) as unknown },
    });
  });
});
