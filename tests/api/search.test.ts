/**
 * Search API Tests - TDD RED Phase
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';
import { createMockYouTubeClient, mockSearchResponse } from '../mocks/youtube-client.js';

const testResultsDir = join(process.cwd(), 'results-test-search');

describe('Search API', () => {
  let mockClient: ReturnType<typeof createMockYouTubeClient>;

  beforeEach(() => {
    vi.resetModules();

    process.env.YOUTUBE_API_KEY = 'test-api-key-123';

    if (!existsSync(testResultsDir)) {
      mkdirSync(testResultsDir, { recursive: true });
    }

    mockClient = createMockYouTubeClient();

    vi.doMock('../../src/config/settings.js', () => ({
      getSettings: () => ({
        apiKey: 'test-api-key-123',
        defaultMaxResults: 50,
        resultsDir: testResultsDir,
      }),
      validateSettings: () => ({ valid: true, errors: [] }),
    }));

    vi.doMock('../../src/core/client.js', () => ({
      getClient: () => mockClient,
      getApiKey: () => 'test-api-key-123',
      resetClient: vi.fn(),
    }));
  });

  afterEach(() => {
    if (existsSync(testResultsDir)) {
      rmSync(testResultsDir, { recursive: true, force: true });
    }
    vi.restoreAllMocks();
  });

  describe('searchVideos', () => {
    it('should search videos by keyword', async () => {
      // Arrange
      const query = 'typescript tutorial';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      const result = await searchVideos(query);

      // Assert
      expect(result).toBeDefined();
      expect(mockClient.search.list).toHaveBeenCalledWith(
        expect.objectContaining({
          q: query,
          type: ['video'],
        })
      );
    });

    it('should return search results with video IDs', async () => {
      // Arrange
      const query = 'test';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      const result = await searchVideos(query);

      // Assert
      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });

    it('should respect maxResults option', async () => {
      // Arrange
      const query = 'test';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      await searchVideos(query, { maxResults: 10 });

      // Assert
      expect(mockClient.search.list).toHaveBeenCalledWith(
        expect.objectContaining({
          maxResults: 10,
        })
      );
    });

    it('should support date filtering', async () => {
      // Arrange
      const query = 'test';
      const publishedAfter = '2024-01-01T00:00:00Z';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      await searchVideos(query, { publishedAfter });

      // Assert
      expect(mockClient.search.list).toHaveBeenCalledWith(
        expect.objectContaining({
          publishedAfter,
        })
      );
    });
  });

  describe('searchChannels', () => {
    it('should search channels by keyword', async () => {
      // Arrange
      const query = 'tech reviews';

      // Act
      const { searchChannels } = await import('../../src/api/search.js');
      const result = await searchChannels(query);

      // Assert
      expect(result).toBeDefined();
      expect(mockClient.search.list).toHaveBeenCalledWith(
        expect.objectContaining({
          q: query,
          type: ['channel'],
        })
      );
    });

    it('should return channel results', async () => {
      // Arrange
      const query = 'test';

      // Act
      const { searchChannels } = await import('../../src/api/search.js');
      const result = await searchChannels(query);

      // Assert
      expect(result.items).toBeDefined();
      expect(Array.isArray(result.items)).toBe(true);
    });
  });

  describe('save behavior', () => {
    it('should save results to search directory by default', async () => {
      // Arrange
      const query = 'test';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      await searchVideos(query);

      // Assert
      const searchDir = join(testResultsDir, 'search');
      expect(existsSync(searchDir)).toBe(true);
      const files = readdirSync(searchDir);
      expect(files.length).toBeGreaterThan(0);
    });

    it('should not save results when save=false', async () => {
      // Arrange
      const query = 'test';

      // Act
      const { searchVideos } = await import('../../src/api/search.js');
      await searchVideos(query, { save: false });

      // Assert
      const searchDir = join(testResultsDir, 'search');
      if (existsSync(searchDir)) {
        const files = readdirSync(searchDir);
        expect(files.length).toBe(0);
      }
    });
  });
});
