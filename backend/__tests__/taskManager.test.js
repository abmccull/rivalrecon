jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    on: jest.fn(),
    rpush: jest.fn().mockResolvedValue(1),
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    quit: jest.fn().mockResolvedValue('OK'),
  }));
});

const TaskManager = require('../services/taskManager');

describe('TaskManager.createTaskMessage', () => {
  let manager;

  beforeEach(() => {
    manager = new TaskManager('redis://localhost:6379');
  });

  afterEach(async () => {
    await manager.close();
  });

  test('builds a Celery envelope with a base64 JSON body', () => {
    const taskId = 'task-123';
    const { messageString, taskId: returnedId } = manager.createTaskMessage(
      'worker.scrape_reviews',
      ['submission-1', 'https://example.com/product'],
      {},
      taskId
    );

    expect(returnedId).toBe(taskId);

    const envelope = JSON.parse(messageString);
    expect(envelope['content-type']).toBe('application/json');
    expect(envelope.properties.correlation_id).toBe(taskId);
    expect(envelope.properties.delivery_info.routing_key).toBe('celery');

    const payload = JSON.parse(Buffer.from(envelope.body, 'base64').toString('utf8'));
    expect(payload.task).toBe('worker.scrape_reviews');
    expect(payload.id).toBe(taskId);
    expect(payload.args).toEqual(['submission-1', 'https://example.com/product']);
    expect(payload.callbacks).toBeNull();
  });

  test('includes a linked analysis callback when provided', () => {
    const link = {
      task: 'worker.analyze_reviews',
      args: ['submission-1'],
      kwargs: {},
      options: {},
    };

    const { messageString } = manager.createTaskMessage(
      'worker.scrape_reviews',
      ['submission-1', 'https://example.com/product'],
      {},
      'task-456',
      link
    );

    const envelope = JSON.parse(messageString);
    const payload = JSON.parse(Buffer.from(envelope.body, 'base64').toString('utf8'));
    expect(payload.callbacks).toEqual([link]);
  });

  test('queues a scrape task and returns the generated task id', async () => {
    const taskId = await manager.queueScrapeTask(
      'submission-1',
      'https://example.com/product'
    );

    expect(typeof taskId).toBe('string');
    expect(taskId.length).toBeGreaterThan(0);
    expect(manager.redis.rpush).toHaveBeenCalledTimes(1);
    expect(manager.redis.rpush.mock.calls[0][0]).toBe('celery');
  });
});
