import { AppController } from './app.controller';

describe('AppController', () => {
  it('root returns the ATS welcome object', () => {
    const controller = new AppController();
    const result = controller.root();
    expect(result.name).toContain('Applicant Tracking System');
    expect(result.docs).toBe('/docs');
  });
});
