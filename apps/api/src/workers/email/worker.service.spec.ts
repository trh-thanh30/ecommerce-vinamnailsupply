import { WorkerEmailService } from './worker.service';

describe('WorkerEmailService template resolution', () => {
  it('finds an MJML template in the application fallback directory', () => {
    const service = new WorkerEmailService({
      host: 'localhost',
      port: 1025,
      secure: false,
      user: '',
      pass: '',
      from: 'test@example.com',
      templatesPath: 'missing-email-templates',
    });

    const template = (service as any).getCompiledTemplate('verification');

    expect(template.engine).toBe('mjml');
    expect(template.render({ code: '123456' })).toContain('123456');
  });
});
