import { AppController } from './app.controller';

describe('AppController', () => {
  it('getData returns the protected data message', () => {
    const controller = new AppController();
    const result = controller.getData();
    expect(result.message).toContain('Protected data');
  });
});
