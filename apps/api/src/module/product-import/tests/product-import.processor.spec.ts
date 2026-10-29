jest.mock('../services/product-import.service', () => ({
  ProductImportService: class ProductImportService {},
}));

import { ProductImportProcessor } from '../product-import.processor';

function job(data: Record<string, unknown>) {
  return {
    data,
    updateProgress: jest.fn().mockResolvedValue(undefined),
  };
}

describe('ProductImportProcessor', () => {
  function buildProcessor() {
    const service = {
      processSession: jest.fn().mockResolvedValue(undefined),
      commitSession: jest.fn().mockResolvedValue(undefined),
      failSession: jest.fn().mockResolvedValue(undefined),
    };

    return {
      processor: new ProductImportProcessor(service as any),
      service,
    };
  }

  it('processes parse jobs', async () => {
    const { processor, service } = buildProcessor();
    const parseJob = job({ type: 'parse', sessionId: 'session-id' });

    await processor.process(parseJob as any);

    expect(parseJob.updateProgress).toHaveBeenNthCalledWith(1, 10);
    expect(service.processSession).toHaveBeenCalledWith('session-id');
    expect(parseJob.updateProgress).toHaveBeenNthCalledWith(2, 100);
    expect(service.commitSession).not.toHaveBeenCalled();
  });

  it('processes commit jobs', async () => {
    const { processor, service } = buildProcessor();
    const dto = {
      selected_item_keys: ['item-1'],
      mode: 'create_only',
      create_missing_brand: true,
      create_missing_category: true,
    };
    const commitJob = job({ type: 'commit', sessionId: 'session-id', dto });

    await processor.process(commitJob as any);

    expect(commitJob.updateProgress).toHaveBeenNthCalledWith(1, 5);
    expect(service.commitSession).toHaveBeenCalledWith('session-id', dto);
    expect(commitJob.updateProgress).toHaveBeenNthCalledWith(2, 100);
    expect(service.processSession).not.toHaveBeenCalled();
  });

  it('marks the session failed and rethrows when a job fails', async () => {
    const { processor, service } = buildProcessor();
    service.processSession.mockRejectedValueOnce(new Error('parse failed'));
    const parseJob = job({ type: 'parse', sessionId: 'session-id' });

    await expect(processor.process(parseJob as any)).rejects.toThrow(
      'parse failed',
    );
    expect(service.failSession).toHaveBeenCalledWith(
      'session-id',
      'parse failed',
    );
  });
});
