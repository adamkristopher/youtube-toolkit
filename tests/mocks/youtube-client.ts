/**
 * Mock YouTube API Client for testing
 */

import { vi } from 'vitest';

// Mock channel response
export const mockChannelResponse = {
  data: {
    items: [
      {
        id: 'UCxxxxxxxxxxxxxxxx',
        snippet: {
          title: 'Test Channel',
          description: 'A test YouTube channel',
          customUrl: '@testchannel',
          publishedAt: '2020-01-01T00:00:00Z',
          thumbnails: {
            default: { url: 'https://example.com/thumb.jpg' },
          },
          country: 'US',
        },
        statistics: {
          viewCount: '1000000',
          subscriberCount: '50000',
          videoCount: '100',
        },
        contentDetails: {
          relatedPlaylists: {
            uploads: 'UUxxxxxxxxxxxxxxxx',
          },
        },
      },
    ],
  },
};

// Mock video response
export const mockVideoResponse = {
  data: {
    items: [
      {
        id: 'dQw4w9WgXcQ',
        snippet: {
          title: 'Test Video',
          description: 'A test video description',
          publishedAt: '2023-06-15T10:00:00Z',
          channelId: 'UCxxxxxxxxxxxxxxxx',
          channelTitle: 'Test Channel',
          tags: ['test', 'video'],
          thumbnails: {
            default: { url: 'https://example.com/video-thumb.jpg' },
          },
        },
        statistics: {
          viewCount: '500000',
          likeCount: '25000',
          commentCount: '1500',
        },
        contentDetails: {
          duration: 'PT5M30S',
        },
      },
    ],
  },
};

// Mock search response
export const mockSearchResponse = {
  data: {
    items: [
      {
        id: { kind: 'youtube#video', videoId: 'dQw4w9WgXcQ' },
        snippet: {
          title: 'Search Result Video',
          description: 'Found via search',
          publishedAt: '2023-06-15T10:00:00Z',
          channelId: 'UCxxxxxxxxxxxxxxxx',
          channelTitle: 'Test Channel',
        },
      },
      {
        id: { kind: 'youtube#channel', channelId: 'UCyyyyyyyyyyyyyyyy' },
        snippet: {
          title: 'Search Result Channel',
          description: 'A channel found via search',
          channelId: 'UCyyyyyyyyyyyyyyyy',
          channelTitle: 'Another Channel',
        },
      },
    ],
    pageInfo: {
      totalResults: 100,
      resultsPerPage: 25,
    },
    nextPageToken: 'CAUQAA',
  },
};

// Mock playlist response
export const mockPlaylistResponse = {
  data: {
    items: [
      {
        id: 'PLxxxxxxxxxxxxxxxx',
        snippet: {
          title: 'Test Playlist',
          description: 'A test playlist',
          publishedAt: '2023-01-01T00:00:00Z',
          channelId: 'UCxxxxxxxxxxxxxxxx',
          channelTitle: 'Test Channel',
        },
        contentDetails: {
          itemCount: 25,
        },
      },
    ],
  },
};

// Mock playlist items response
export const mockPlaylistItemsResponse = {
  data: {
    items: [
      {
        snippet: {
          title: 'Playlist Video 1',
          description: 'First video in playlist',
          position: 0,
          resourceId: {
            kind: 'youtube#video',
            videoId: 'video1',
          },
        },
      },
      {
        snippet: {
          title: 'Playlist Video 2',
          description: 'Second video in playlist',
          position: 1,
          resourceId: {
            kind: 'youtube#video',
            videoId: 'video2',
          },
        },
      },
    ],
    pageInfo: {
      totalResults: 25,
      resultsPerPage: 50,
    },
  },
};

// Create mock YouTube client
export const createMockYouTubeClient = () => ({
  channels: {
    list: vi.fn().mockResolvedValue(mockChannelResponse),
  },
  videos: {
    list: vi.fn().mockResolvedValue(mockVideoResponse),
  },
  search: {
    list: vi.fn().mockResolvedValue(mockSearchResponse),
  },
  playlists: {
    list: vi.fn().mockResolvedValue(mockPlaylistResponse),
  },
  playlistItems: {
    list: vi.fn().mockResolvedValue(mockPlaylistItemsResponse),
  },
});

// Mock google.youtube factory
export const mockYouTube = vi.fn().mockReturnValue(createMockYouTubeClient());
