# YouTube Analytics Toolkit

A TypeScript toolkit for YouTube Data API v3 analysis. Get stats on any public YouTube channel or video with automatic result persistence.

## Features

- Fetch channel statistics (subscribers, views, video count)
- Analyze video performance and engagement metrics
- Search for videos and channels
- Compare multiple channels side-by-side
- Automatic JSON result saving with metadata
- Full TypeScript support with type definitions

## Installation

```bash
npm install
```

## Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project (or select an existing one)
3. Enable the **YouTube Data API v3**
4. Go to **Credentials** > **Create Credentials** > **API Key**
5. Copy the API key and create a `.env` file:

```bash
YOUTUBE_API_KEY=your-api-key-here
```

## Quick Start

```typescript
import { getChannelStats, analyzeVideo, searchVideos } from './src/index.js';

// Get channel statistics
const stats = await getChannelStats('UCxxxxxxxx');
// → { subscribers: 1000000, views: 50000000, videoCount: 500 }

// Analyze video engagement
const analysis = await analyzeVideo('dQw4w9WgXcQ');
// → { video: {...}, engagement: { likeRate: 4.2, commentRate: 0.12, ... } }

// Search for videos
const results = await searchVideos('typescript tutorial', { maxResults: 10 });
```

## API Reference

### Channel Functions

#### `getChannel(channelId, options?)`

Get full channel details including statistics and metadata.

```typescript
const channel = await getChannel('UCxxxxxxxx');
```

**Returns:** `ChannelResponse`
```typescript
{
  id: string;
  title: string;
  description: string;
  customUrl?: string;
  publishedAt: string;
  country?: string;
  thumbnails?: { default?, medium?, high? };
  statistics: {
    viewCount: string;
    subscriberCount: string;
    videoCount: string;
  };
  uploadsPlaylistId?: string;
}
```

---

#### `getChannelStats(channelId)`

Get simplified channel statistics as numbers.

```typescript
const stats = await getChannelStats('UCxxxxxxxx');
// → { subscribers: 1000000, views: 50000000, videoCount: 500 }
```

**Returns:** `ChannelStats`
```typescript
{
  subscribers: number;
  views: number;
  videoCount: number;
}
```

---

#### `getMultipleChannels(channelIds, options?)`

Batch fetch multiple channels in a single API call.

```typescript
const channels = await getMultipleChannels(['UC1', 'UC2', 'UC3']);
```

**Returns:** `ChannelResponse[]`

---

#### `analyzeChannel(channelId)`

Comprehensive channel analysis with recent videos and calculated metrics.

```typescript
const analysis = await analyzeChannel('UCxxxxxxxx');
```

**Returns:** `ChannelAnalysis`
```typescript
{
  channel: ChannelResponse;
  recentVideos: VideoResponse[];
  stats: {
    subscribers: number;
    totalViews: number;
    videoCount: number;
    avgViewsPerVideo: number;
  };
}
```

---

#### `compareChannels(channelIds)`

Compare multiple channels side-by-side, sorted by subscriber count.

```typescript
const comparison = await compareChannels(['UC1', 'UC2', 'UC3']);
```

**Returns:**
```typescript
{
  channels: Array<{
    id: string;
    title: string;
    subscribers: number;
    views: number;
    videoCount: number;
    viewsPerVideo: number;
  }>;
  summary: {
    totalChannels: number;
    totalSubscribers: number;
    totalViews: number;
    topBySubscribers: string;
  };
}
```

---

### Video Functions

#### `getVideo(videoId, options?)`

Get full video details including statistics and metadata.

```typescript
const video = await getVideo('dQw4w9WgXcQ');
```

**Returns:** `VideoResponse`
```typescript
{
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  channelId: string;
  channelTitle: string;
  tags?: string[];
  thumbnails?: { default?, medium?, high? };
  statistics: {
    viewCount: string;
    likeCount: string;
    commentCount: string;
  };
  duration?: string;
}
```

---

#### `getVideoStats(videoId)`

Get simplified video statistics as numbers.

```typescript
const stats = await getVideoStats('dQw4w9WgXcQ');
// → { views: 1500000000, likes: 15000000, comments: 2500000 }
```

**Returns:** `VideoStats`
```typescript
{
  views: number;
  likes: number;
  comments: number;
}
```

---

#### `getMultipleVideos(videoIds, options?)`

Batch fetch multiple videos in a single API call.

```typescript
const videos = await getMultipleVideos(['vid1', 'vid2', 'vid3']);
```

**Returns:** `VideoResponse[]`

---

#### `getChannelVideos(channelId, options?)`

Get recent videos from a channel's uploads playlist.

```typescript
const videos = await getChannelVideos('UCxxxxxxxx', { maxResults: 20 });
```

**Options:**
```typescript
{
  maxResults?: number;  // Default: 50
  save?: boolean;       // Default: true
}
```

**Returns:** `VideoResponse[]`

---

#### `analyzeVideo(videoId)`

Full video analysis with engagement metrics.

```typescript
const analysis = await analyzeVideo('dQw4w9WgXcQ');
```

**Returns:** `VideoAnalysis`
```typescript
{
  video: VideoResponse;
  engagement: {
    views: number;
    likes: number;
    comments: number;
    likeRate: number;     // Percentage of views that liked
    commentRate: number;  // Percentage of views that commented
  };
}
```

---

### Search Functions

#### `searchVideos(query, options?)`

Search for videos by keyword.

```typescript
const results = await searchVideos('typescript tutorial', {
  maxResults: 20,
  order: 'viewCount',
  publishedAfter: '2024-01-01T00:00:00Z',
});
```

**Options:**
```typescript
{
  maxResults?: number;        // Default: 50
  publishedAfter?: string;    // ISO date string
  publishedBefore?: string;   // ISO date string
  order?: 'date' | 'rating' | 'relevance' | 'title' | 'videoCount' | 'viewCount';
  save?: boolean;             // Default: true
}
```

**Returns:** `SearchResponse`
```typescript
{
  items: SearchResultItem[];
  pageInfo?: { totalResults: number; resultsPerPage: number };
  nextPageToken?: string;
  prevPageToken?: string;
}
```

---

#### `searchChannels(query, options?)`

Search for channels by keyword.

```typescript
const results = await searchChannels('web development', { maxResults: 10 });
```

**Options:** Same as `searchVideos` (except date filters)

**Returns:** `SearchResponse`

---

#### `searchAndAnalyze(query, maxResults?)`

Search for videos and fetch full statistics for each result.

```typescript
const analysis = await searchAndAnalyze('react hooks', 10);
```

**Returns:**
```typescript
{
  query: string;
  videos: Array<{
    id: string;
    title: string;
    channelTitle: string;
    views: number;
    likes: number;
    comments: number;
    publishedAt: string;
  }>;
}
```

---

### Storage Functions

All API calls automatically save results to the `results/` directory. You can also use these functions directly:

#### `saveResult(data, category, operation, name?)`

Save data to a JSON file with metadata.

```typescript
saveResult(myData, 'channels', 'custom_analysis', 'my_channel');
// → results/channels/my_channel.json
```

---

#### `loadResult(filepath)`

Load a previously saved result.

```typescript
const result = loadResult('results/channels/my_channel.json');
// → { metadata: {...}, data: {...} }
```

---

#### `listResults(category, limit?)`

List saved results for a category (newest first).

```typescript
const files = listResults('videos', 10);
// → ['results/videos/...', ...]
```

---

#### `getLatestResult(category, operation?)`

Get the most recent result for a category.

```typescript
const latest = getLatestResult('search', 'videos');
```

---

## Options Reference

### Common Options

All fetch functions accept an options object with:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `save` | `boolean` | `true` | Whether to save results to JSON |

### Search Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `maxResults` | `number` | `50` | Maximum results to return |
| `order` | `string` | `'relevance'` | Sort order (see values below) |
| `publishedAfter` | `string` | - | ISO date string filter |
| `publishedBefore` | `string` | - | ISO date string filter |
| `save` | `boolean` | `true` | Whether to save results |

**Order values:** `'date'`, `'rating'`, `'relevance'`, `'title'`, `'videoCount'`, `'viewCount'`

---

## Output Structure

Results are automatically saved to:

```
results/
├── channels/           # Channel data and comparisons
├── videos/             # Video data and analysis
├── search/             # Search results
└── summaries/          # Human-readable summaries
```

Each saved file includes metadata:

```json
{
  "metadata": {
    "savedAt": "2024-01-15T10:30:00.000Z",
    "category": "channels",
    "operation": "channel_analysis",
    "name": "Channel Name"
  },
  "data": {
    // ... actual result data
  }
}
```

---

## CLI Usage

Run functions directly from the terminal:

```bash
# Get channel stats
npx tsx -e "import { getChannelStats } from './src/index.js'; getChannelStats('UCxxxxxxxx').then(console.log)"

# Search videos
npx tsx -e "import { searchVideos } from './src/index.js'; searchVideos('react').then(r => console.log(JSON.stringify(r, null, 2)))"

# Analyze channel
npx tsx -e "import { analyzeChannel } from './src/index.js'; analyzeChannel('UCxxxxxxxx').then(console.log)"

# Compare channels
npx tsx -e "import { compareChannels } from './src/index.js'; compareChannels(['UC1', 'UC2']).then(console.log)"
```

Or run the help command:

```bash
npm start
```

---

## Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run main entry point (shows help) |
| `npm test` | Run all tests |
| `npm run test:watch` | Run tests in watch mode |

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `YOUTUBE_API_KEY` | Yes | - | YouTube Data API v3 key |
| `YOUTUBE_DEFAULT_MAX_RESULTS` | No | `50` | Default pagination limit |

---

## Data Access

### Public Data (Available)

| Resource | Data |
|----------|------|
| Channels | Subscribers, views, video count, description, thumbnails |
| Videos | Views, likes, comments, duration, title, description, tags |
| Search | Find videos/channels/playlists by keyword |

### Private Data (Not Available)

These require OAuth and channel owner permission:
- Revenue/earnings
- Watch time analytics
- Audience demographics
- Traffic sources

---

## Requirements

- Node.js >= 18.0.0
- YouTube Data API v3 key

---

## License

MIT
