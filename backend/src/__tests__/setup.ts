// Test setup file
import { beforeAll, afterAll } from '@jest/globals';

// Set test environment variables
process.env['NODE_ENV'] = 'test';
process.env['DATABASE_URL'] = 'postgresql://postgres:password@localhost:5432/polling_system_test?schema=public';
process.env['PORT'] = '3002';

beforeAll(() => {
  console.log('Setting up test environment...');
});

afterAll(() => {
  console.log('Cleaning up test environment...');
});
