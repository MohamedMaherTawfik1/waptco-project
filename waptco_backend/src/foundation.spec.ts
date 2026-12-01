import { HealthController } from './health.controller';
import { ResponseEnvelopeInterceptor } from './common/interceptors/response-envelope.interceptor';
import { of, lastValueFrom } from 'rxjs';

describe('foundation', () => {
  it('returns the health envelope', () => {
    expect(new HealthController().health()).toEqual({ data: { status: 'ok' } });
  });
  it('wraps values without double wrapping envelopes', async () => {
    const interceptor = new ResponseEnvelopeInterceptor();
    const context = {} as never;
    expect(
      await lastValueFrom(
        interceptor.intercept(context, { handle: () => of('ok') }),
      ),
    ).toEqual({ data: 'ok' });
    expect(
      await lastValueFrom(
        interceptor.intercept(context, { handle: () => of({ data: [1] }) }),
      ),
    ).toEqual({ data: [1] });
  });
});
