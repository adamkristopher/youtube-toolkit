/**
 * Channels API Tests - TDD RED Phase
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';
import { createMockYouTubeClient, mockChannelResponse } from '../mocks/youtube-client.js';

const testResultsDir = join(process.cwd(), 'results-test-channels');

describe('Channels API', () => {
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

  describe('getChannel', () => {
    it('should get channel by ID', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannel } = await import('../../src/api/channels.js');
      const result = await getChannel(channelId);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(channelId);
      expect(mockClient.channels.list).toHaveBeenCalledWith(
        expect.objectContaining({
          id: [channelId],
          part: ['snippet', 'statistics', 'contentDetails'],
        })
      );
    });

    it('should return channel snippet data', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannel } = await import('../../src/api/channels.js');
      const result = await getChannel(channelId);

      // Assert
      expect(result.title).toBe('Test Channel');
      expect(result.description).toBe('A test YouTube channel');
      expect(result.customUrl).toBe('@testchannel');
    });

    it('should return channel statistics', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannel } = await import('../../src/api/channels.js');
      const result = await getChannel(channelId);

      // Assert
      expect(result.statistics).toBeDefined();
      expect(result.statistics.subscriberCount).toBe('50000');
      expect(result.statistics.viewCount).toBe('1000000');
      expect(result.statistics.videoCount).toBe('100');
    });
  });

  describe('getChannelStats', () => {
    it('should return simplified statistics object', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannelStats } = await import('../../src/api/channels.js');
      const result = await getChannelStats(channelId);

      // Assert
      expect(result.subscribers).toBe(50000);
      expect(result.views).toBe(1000000);
      expect(result.videoCount).toBe(100);
    });
  });

  describe('getMultipleChannels', () => {
    it('should get multiple channels in batch', async () => {
      // Arrange
      const channelIds = ['UC1', 'UC2', 'UC3'];

      // Act
      const { getMultipleChannels } = await import('../../src/api/channels.js');
      const result = await getMultipleChannels(channelIds);

      // Assert
      expect(mockClient.channels.list).toHaveBeenCalledWith(
        expect.objectContaining({
          id: channelIds,
        })
      );
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('save behavior', () => {
    it('should save results to channels directory by default', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannel } = await import('../../src/api/channels.js');
      await getChannel(channelId);

      // Assert
      const channelsDir = join(testResultsDir, 'channels');
      expect(existsSync(channelsDir)).toBe(true);
      const files = readdirSync(channelsDir);
      expect(files.length).toBeGreaterThan(0);
    });

    it('should not save results when save=false', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannel } = await import('../../src/api/channels.js');
      await getChannel(channelId, { save: false });

      // Assert
      const channelsDir = join(testResultsDir, 'channels');
      if (existsSync(channelsDir)) {
        const files = readdirSync(channelsDir);
        expect(files.length).toBe(0);
      }
    });
  });
});
