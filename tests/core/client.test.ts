/**
 * YouTube Client Tests - TDD RED Phase
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mockYouTube, createMockYouTubeClient } from '../mocks/youtube-client.js';

// Mock googleapis
vi.mock('googleapis', () => ({
  google: {
    youtube: mockYouTube,
  },
}));

describe('YouTube Client', () => {
  beforeEach(() => {
    vi.resetModules();

    process.env.YOUTUBE_API_KEY = 'test-api-key-123';

    // Re-mock googleapis after resetModules
    vi.doMock('googleapis', () => ({
      google: {
        youtube: mockYouTube,
      },
    }));

    vi.doMock('../../src/config/settings.js', () => ({
      getSettings: () => ({
        apiKey: 'test-api-key-123',
        defaultMaxResults: 50,
        resultsDir: '/tmp/results',
      }),
      validateSettings: () => ({ valid: true, errors: [] }),
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getClient', () => {
    it('should return a YouTube API client', async () => {
      // Arrange & Act
      const { getClient } = await import('../../src/core/client.js');
      const client = getClient();

      // Assert
      expect(client).toBeDefined();
      expect(client.channels).toBeDefined();
      expect(client.videos).toBeDefined();
      expect(client.search).toBeDefined();
    });

    it('should return the same client instance (singleton)', async () => {
      // Arrange & Act
      const { getClient } = await import('../../src/core/client.js');
      const client1 = getClient();
      const client2 = getClient();

      // Assert
      expect(client1).toBe(client2);
    });

    it('should throw error if API key is invalid', async () => {
      // Arrange
      vi.doMock('../../src/config/settings.js', () => ({
        getSettings: () => ({
          apiKey: '',
          defaultMaxResults: 50,
          resultsDir: '/tmp/results',
        }),
        validateSettings: () => ({ valid: false, errors: ['YOUTUBE_API_KEY is required'] }),
      }));

      // Act & Assert
      const { getClient } = await import('../../src/core/client.js');
      expect(() => getClient()).toThrow('Invalid YouTube credentials');
    });
  });

  describe('getApiKey', () => {
    it('should return the API key from settings', async () => {
      // Arrange & Act
      const { getApiKey } = await import('../../src/core/client.js');
      const apiKey = getApiKey();

      // Assert
      expect(apiKey).toBe('test-api-key-123');
    });
  });

  describe('resetClient', () => {
    it('should reset without throwing an error', async () => {
      // Arrange & Act
      const { resetClient } = await import('../../src/core/client.js');

      // Assert - resetClient should not throw
      expect(() => resetClient()).not.toThrow();
    });
  });
});
