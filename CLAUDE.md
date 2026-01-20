# YouTube Analytics Toolkit

## Overview

This is a TypeScript toolkit for YouTube Data API v3 analysis. Get stats on any public YouTube channel or video. Claude executes analysis functions on your behalf and saves structured results to JSON files.

## Project Structure

```
youtube/
├── .env                      # API credentials (DO NOT COMMIT)
├── src/
│   ├── index.ts              # High-level convenience functions
│   ├── config/
│   │   └── settings.ts       # Configuration and defaults
│   ├── core/
│   │   ├── client.ts         # YouTube API client
│   │   └── storage.ts        # Auto-save results to JSON
│   └── api/
│       ├── channels.ts       # Channel data
│       ├── videos.ts         # Video data
│       └── search.ts         # Search functionality
└── results/
    ├── channels/             # Channel data
    ├── videos/               # Video data
    ├── search/               # Search results
    └── summaries/            # Human-readable markdown summaries
```

## How to Use (Prompting Claude)

### Basic Analysis Requests

Just tell Claude what you want to analyze:

**Channels:**
- "Get stats for this YouTube channel: UCxxxxxxxx"
- "Compare these 3 channels: UC1, UC2, UC3"
- "Analyze this channel and show me their recent video performance"

**Videos:**
- "Get the stats for this video: dQw4w9WgXcQ"
- "Analyze the engagement on this video"
- "Get all videos from this channel"

**Search:**
- "Search for 'typescript tutorial' videos"
- "Find the top channels about 'web development'"
- "Search and analyze the top 10 videos about 'react'"

### Specific Function Requests

For more control, request specific functions:

**Channels:**
- "Run `getChannelStats('UCxxxxxxxx')` to get subscriber count"
- "Run `analyzeChannel('UCxxxxxxxx')` for full analysis with recent videos"
- "Run `compareChannels(['UC1', 'UC2', 'UC3'])` to compare channels"

**Videos:**
- "Run `getVideoStats('videoId')` to get views/likes/comments"
- "Run `analyzeVideo('videoId')` for engagement metrics"
- "Run `getChannelVideos('channelId')` to get recent uploads"

**Search:**
- "Run `searchVideos('query')` to find videos"
- "Run `searchAndAnalyze('query')` to search and get full stats"

## Available Functions

### Channel Functions
| Function | Purpose |
|----------|---------|
| `getChannel(channelId)` | Get full channel details |
| `getChannelStats(channelId)` | Get simplified stats (subscribers, views, videoCount) |
| `getMultipleChannels(channelIds)` | Batch get multiple channels |
| `analyzeChannel(channelId)` | Full analysis with recent videos |
| `compareChannels(channelIds)` | Compare multiple channels |

### Video Functions
| Function | Purpose |
|----------|---------|
| `getVideo(videoId)` | Get full video details |
| `getVideoStats(videoId)` | Get simplified stats (views, likes, comments) |
| `getMultipleVideos(videoIds)` | Batch get multiple videos |
| `getChannelVideos(channelId, options?)` | Get videos from a channel |
| `analyzeVideo(videoId)` | Full analysis with engagement metrics |

### Search Functions
| Function | Purpose |
|----------|---------|
| `searchVideos(query, options?)` | Search for videos |
| `searchChannels(query, options?)` | Search for channels |
| `searchAndAnalyze(query, maxResults?)` | Search and get full stats |

## Options

### Search Options
```typescript
{
  maxResults?: number;        // Default: 50
  publishedAfter?: string;    // ISO date string
  publishedBefore?: string;   // ISO date string
  order?: 'date' | 'rating' | 'relevance' | 'title' | 'videoCount' | 'viewCount';
  save?: boolean;             // Default: true
}
```

### Channel/Video Options
```typescript
{
  save?: boolean;             // Default: true
}
```

### Channel Videos Options
```typescript
{
  maxResults?: number;        // Default: 50
  save?: boolean;             // Default: true
}
```

## Example Usage

```typescript
// Get any YouTube channel's stats
const stats = await getChannelStats('UCBcRF18a7Qf58cCRy5xuWwQ');
// → { subscribers: 1000000, views: 50000000, videoCount: 500 }

// Search for videos
const results = await searchVideos('typescript tutorial', { maxResults: 10 });

// Analyze competitor channel
const analysis = await analyzeChannel('UCvjgXvBlldQfXhFvINMxgkQ');
// → { channel, recentVideos, stats: { avgViewsPerVideo, ... } }

// Compare multiple channels
const comparison = await compareChannels(['UC1', 'UC2', 'UC3']);
// → { channels: [...], summary: { topBySubscribers, ... } }

// Get video engagement
const videoAnalysis = await analyzeVideo('dQw4w9WgXcQ');
// → { video, engagement: { likeRate, commentRate, ... } }
```

## Running from Terminal

```bash
# Get channel stats
npx tsx -e "import { getChannelStats } from './src/index.js'; getChannelStats('UCxxxxxxxx').then(console.log)"

# Search videos
npx tsx -e "import { searchVideos } from './src/index.js'; searchVideos('react').then(r => console.log(JSON.stringify(r, null, 2)))"

# Analyze channel
npx tsx -e "import { analyzeChannel } from './src/index.js'; analyzeChannel('UCxxxxxxxx').then(console.log)"
```

## Credentials

Located in `.env` (not committed to git):
```
YOUTUBE_API_KEY=your-api-key-here
```

Get credentials by:
1. Go to https://console.cloud.google.com
2. Create a project (or select existing)
3. Enable "YouTube Data API v3"
4. Go to Credentials > Create Credentials > API Key
5. Copy the API key to `.env`

## Data You Can Access (Public)

| Resource | Data Available |
|----------|---------------|
| **Channels** | Subscribers, views, video count, description, thumbnails |
| **Videos** | Views, likes, comments, duration, title, description, tags |
| **Search** | Find videos/channels/playlists by keyword |

## Data You Cannot Access (Private)

These require OAuth and are only available to channel owners:
- Revenue/earnings
- Watch time analytics
- Audience demographics
- Traffic sources
