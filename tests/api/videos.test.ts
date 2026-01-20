/**
 * Videos API Tests - TDD RED Phase
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, rmSync, readdirSync } from 'fs';
import { join } from 'path';
import { createMockYouTubeClient, mockVideoResponse, mockPlaylistItemsResponse } from '../mocks/youtube-client.js';

const testResultsDir = join(process.cwd(), 'results-test-videos');

describe('Videos API', () => {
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

  describe('getVideo', () => {
    it('should get video by ID', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideo } = await import('../../src/api/videos.js');
      const result = await getVideo(videoId);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe(videoId);
      expect(mockClient.videos.list).toHaveBeenCalledWith(
        expect.objectContaining({
          id: [videoId],
          part: ['snippet', 'statistics', 'contentDetails'],
        })
      );
    });

    it('should return video snippet data', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideo } = await import('../../src/api/videos.js');
      const result = await getVideo(videoId);

      // Assert
      expect(result.title).toBe('Test Video');
      expect(result.description).toBe('A test video description');
      expect(result.channelTitle).toBe('Test Channel');
    });

    it('should return video statistics', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideo } = await import('../../src/api/videos.js');
      const result = await getVideo(videoId);

      // Assert
      expect(result.statistics).toBeDefined();
      expect(result.statistics.viewCount).toBe('500000');
      expect(result.statistics.likeCount).toBe('25000');
      expect(result.statistics.commentCount).toBe('1500');
    });
  });

  describe('getVideoStats', () => {
    it('should return simplified statistics object', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideoStats } = await import('../../src/api/videos.js');
      const result = await getVideoStats(videoId);

      // Assert
      expect(result.views).toBe(500000);
      expect(result.likes).toBe(25000);
      expect(result.comments).toBe(1500);
    });
  });

  describe('getMultipleVideos', () => {
    it('should get multiple videos in batch', async () => {
      // Arrange
      const videoIds = ['video1', 'video2', 'video3'];

      // Act
      const { getMultipleVideos } = await import('../../src/api/videos.js');
      const result = await getMultipleVideos(videoIds);

      // Assert
      expect(mockClient.videos.list).toHaveBeenCalledWith(
        expect.objectContaining({
          id: videoIds,
        })
      );
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getChannelVideos', () => {
    it('should get videos from channel uploads playlist', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannelVideos } = await import('../../src/api/videos.js');
      const result = await getChannelVideos(channelId);

      // Assert
      expect(Array.isArray(result)).toBe(true);
      expect(mockClient.channels.list).toHaveBeenCalled();
      expect(mockClient.playlistItems.list).toHaveBeenCalled();
    });

    it('should respect maxResults option', async () => {
      // Arrange
      const channelId = 'UCxxxxxxxxxxxxxxxx';

      // Act
      const { getChannelVideos } = await import('../../src/api/videos.js');
      await getChannelVideos(channelId, { maxResults: 10 });

      // Assert
      expect(mockClient.playlistItems.list).toHaveBeenCalledWith(
        expect.objectContaining({
          maxResults: 10,
        })
      );
    });
  });

  describe('save behavior', () => {
    it('should save results to videos directory by default', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideo } = await import('../../src/api/videos.js');
      await getVideo(videoId);

      // Assert
      const videosDir = join(testResultsDir, 'videos');
      expect(existsSync(videosDir)).toBe(true);
      const files = readdirSync(videosDir);
      expect(files.length).toBeGreaterThan(0);
    });

    it('should not save results when save=false', async () => {
      // Arrange
      const videoId = 'dQw4w9WgXcQ';

      // Act
      const { getVideo } = await import('../../src/api/videos.js');
      await getVideo(videoId, { save: false });

      // Assert
      const videosDir = join(testResultsDir, 'videos');
      if (existsSync(videosDir)) {
        const files = readdirSync(videosDir);
        expect(files.length).toBe(0);
      }
    });
  });
});
