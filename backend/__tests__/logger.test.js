const fs = require('fs');
const path = require('path');

describe('logger', () => {
  beforeAll(() => {
    fs.mkdirSync(path.join(__dirname, '..', 'logs'), { recursive: true });
  });

  test('exports a winston logger with standard levels', () => {
    const logger = require('../utils/logger');
    expect(typeof logger.info).toBe('function');
    expect(typeof logger.error).toBe('function');
    expect(typeof logger.debug).toBe('function');
  });
});
