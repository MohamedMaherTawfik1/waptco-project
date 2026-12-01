/* eslint-disable @typescript-eslint/unbound-method */
jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/typeorm', () => ({
  InjectRepository: () => () => undefined,
}));
import 'reflect-metadata';
import { IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { PERMISSION_KEY } from '../auth/permission.decorator';
import {
  PagesHomeController,
  PublicPagesHomeController,
} from './pages-home.controller';
it('marks public reads explicitly and requires admin permissions on every management route', () => {
  expect(
    Reflect.getMetadata(PERMISSION_KEY, PagesHomeController.prototype.list),
  ).toBe('pages-home:read');
  expect(
    Reflect.getMetadata(PERMISSION_KEY, PagesHomeController.prototype.get),
  ).toBe('pages-home:read');
  expect(
    Reflect.getMetadata(PERMISSION_KEY, PagesHomeController.prototype.save),
  ).toBe('pages-home:write');
  expect(
    Reflect.getMetadata(IS_PUBLIC_KEY, PublicPagesHomeController.prototype.get),
  ).toBe(true);
  expect(
    Reflect.getMetadata(IS_PUBLIC_KEY, PagesHomeController.prototype.save),
  ).toBeUndefined();
});
