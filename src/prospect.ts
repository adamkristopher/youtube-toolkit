/**
 * YouTube Outreach Prospecting Script
 * Finds quality creators who review PM/productivity tools
 */

import { searchVideos, getChannel, getChannelVideos } from './index.js';
import { saveResult } from './core/storage.js';

interface ChannelProspect {
  channelId: string;
  channelName: string;
  subscribers: number;
  totalVideos: number;
  channelAgeMonths: number;
  avgRecentViews: number;
  engagementRatio: number;
  likeRatio: number;
  avgComments: number;
  videosPerMonth: number;
  relevantVideos: { title: string; url: string; views: number }[];
  qualityScore: 'A' | 'B' | 'C';
  notes: string;
}

interface DisqualifiedChannel {
  channelId: string;
  channelName: string;
  subscribers: number;
  reason: string;
}

interface ProspectingResults {
  searchQueries: string[];
  runDate: string;
  qualified: ChannelProspect[];
  disqualified: DisqualifiedChannel[];
  summary: {
    totalChannelsFound: number;
    qualified: number;
    disqualified: number;
    gradeA: number;
    gradeB: number;
    gradeC: number;
  };
}

const SEARCH_QUERIES = [
  // Core PM tools
  'clickup review',
  'clickup tutorial',
  'monday.com review',
  'monday.com tutorial',
  'asana review',
  'asana tutorial',
  'jira tutorial',
  'jira review',
  'notion review',
  'notion tutorial',
  'trello review',
  'basecamp review',
  'teamwork review',
  'wrike review',
  'smartsheet review',

  // Comparison/best-of content
  'project management tools comparison',
  'best task management app',
  'best project management software',
  'clickup vs notion',
  'monday vs asana',
  'asana vs clickup',
  'notion vs clickup',
  'best productivity apps',
  'project management for teams',

  // Use case searches
  'project management for freelancers',
  'task management for small business',
  'team collaboration tools',
  'workflow automation tools',
  'productivity tools review',
  'work management software',
];

async function calculateChannelAge(publishedAt: string): Promise<number> {
  const created = new Date(publishedAt);
  const now = new Date();
  const months = (now.getFullYear() - created.getFullYear()) * 12 +
                 (now.getMonth() - created.getMonth());
  return Math.max(1, months);
}

function calculateQualityScore(
  engagementRatio: number,
  likeRatio: number,
  avgComments: number,
  videosPerMonth: number
): 'A' | 'B' | 'C' | null {
  // Disqualify content farms
  if (videosPerMonth > 30) return null;

  // Grade A: >10% engagement, >2% likes, real comments, <10 vids/month
  if (engagementRatio > 10 && likeRatio > 2 && avgComments > 5 && videosPerMonth < 10) {
    return 'A';
  }

  // Grade B: 5-10% engagement, reasonable metrics
  if (engagementRatio >= 5 && likeRatio >= 1 && avgComments >= 3) {
    return 'B';
  }

  // Grade C: Borderline
  if (engagementRatio >= 2 && likeRatio >= 0.5) {
    return 'C';
  }

  return null;
}

export async function runProspecting(): Promise<ProspectingResults> {
  console.log('\n🔍 Starting YouTube Outreach Prospecting...\n');

  const channelMap = new Map<string, { videos: { title: string; channelTitle: string; videoId: string }[] }>();

  // Step 1: Run all searches and collect unique channels
  console.log('📋 Running searches...');
  for (const query of SEARCH_QUERIES) {
    console.log(`  → Searching: "${query}"`);
    try {
      const results = await searchVideos(query, { maxResults: 30, save: false });

      for (const item of results.items) {
        const channelId = item.snippet.channelId;
        const videoId = item.id.videoId;

        if (!channelMap.has(channelId)) {
          channelMap.set(channelId, { videos: [] });
        }

        if (videoId) {
          channelMap.get(channelId)!.videos.push({
            title: item.snippet.title,
            channelTitle: item.snippet.channelTitle,
            videoId,
          });
        }
      }
    } catch (error) {
      console.log(`  ⚠️ Search failed for "${query}": ${error}`);
    }
  }

  console.log(`\n📊 Found ${channelMap.size} unique channels\n`);

  const qualified: ChannelProspect[] = [];
  const disqualified: DisqualifiedChannel[] = [];

  // Step 2: Analyze each channel
  console.log('🔬 Analyzing channels...\n');
  let processed = 0;

  for (const [channelId, data] of channelMap) {
    processed++;
    const channelTitle = data.videos[0]?.channelTitle || 'Unknown';
    console.log(`[${processed}/${channelMap.size}] Analyzing: ${channelTitle}`);

    try {
      // Get channel details
      const channel = await getChannel(channelId, { save: false });
      const subscribers = parseInt(channel.statistics.subscriberCount, 10);
      const totalVideos = parseInt(channel.statistics.videoCount, 10);

      // Filter: 5K - 100K subscribers
      if (subscribers < 5000) {
        disqualified.push({
          channelId,
          channelName: channel.title,
          subscribers,
          reason: `Too small: ${subscribers.toLocaleString()} subscribers (min 5K)`,
        });
        console.log(`  ❌ Too small: ${subscribers.toLocaleString()} subs`);
        continue;
      }

      if (subscribers > 100000) {
        disqualified.push({
          channelId,
          channelName: channel.title,
          subscribers,
          reason: `Too large: ${subscribers.toLocaleString()} subscribers (max 100K)`,
        });
        console.log(`  ❌ Too large: ${subscribers.toLocaleString()} subs`);
        continue;
      }

      // Get channel age
      const channelAgeMonths = await calculateChannelAge(channel.publishedAt);
      const videosPerMonth = totalVideos / channelAgeMonths;

      // Content farm check
      if (videosPerMonth > 30) {
        disqualified.push({
          channelId,
          channelName: channel.title,
          subscribers,
          reason: `Content farm: ${videosPerMonth.toFixed(1)} videos/month (${totalVideos} total videos)`,
        });
        console.log(`  ❌ Content farm: ${videosPerMonth.toFixed(1)} vids/month`);
        continue;
      }

      // Get recent videos for engagement analysis
      const recentVideos = await getChannelVideos(channelId, { maxResults: 10, save: false });

      if (recentVideos.length === 0) {
        disqualified.push({
          channelId,
          channelName: channel.title,
          subscribers,
          reason: 'No recent videos found',
        });
        continue;
      }

      // Calculate metrics from last 10 videos
      const viewsList = recentVideos.map(v => parseInt(v.statistics.viewCount, 10));
      const likesList = recentVideos.map(v => parseInt(v.statistics.likeCount, 10));
      const commentsList = recentVideos.map(v => parseInt(v.statistics.commentCount, 10));

      const avgRecentViews = viewsList.reduce((a, b) => a + b, 0) / viewsList.length;
      const avgLikes = likesList.reduce((a, b) => a + b, 0) / likesList.length;
      const avgComments = commentsList.reduce((a, b) => a + b, 0) / commentsList.length;

      const engagementRatio = (avgRecentViews / subscribers) * 100;
      const likeRatio = avgRecentViews > 0 ? (avgLikes / avgRecentViews) * 100 : 0;

      // Calculate quality score
      const qualityScore = calculateQualityScore(engagementRatio, likeRatio, avgComments, videosPerMonth);

      if (!qualityScore) {
        disqualified.push({
          channelId,
          channelName: channel.title,
          subscribers,
          reason: `Low engagement: ${engagementRatio.toFixed(1)}% views/subs, ${likeRatio.toFixed(1)}% likes, ${avgComments.toFixed(0)} comments avg`,
        });
        console.log(`  ❌ Low engagement: ${engagementRatio.toFixed(1)}%`);
        continue;
      }

      // Build relevant videos list
      const relevantVideos = data.videos.slice(0, 5).map(v => ({
        title: v.title,
        url: `https://youtube.com/watch?v=${v.videoId}`,
        views: 0, // Would need another API call to get this
      }));

      // Build notes
      const notes: string[] = [];
      if (qualityScore === 'A') notes.push('Excellent engagement');
      if (avgComments > 20) notes.push('Active community');
      if (videosPerMonth < 5) notes.push('Quality over quantity');
      if (engagementRatio > 20) notes.push('Highly engaged audience');

      qualified.push({
        channelId,
        channelName: channel.title,
        subscribers,
        totalVideos,
        channelAgeMonths,
        avgRecentViews: Math.round(avgRecentViews),
        engagementRatio: parseFloat(engagementRatio.toFixed(2)),
        likeRatio: parseFloat(likeRatio.toFixed(2)),
        avgComments: parseFloat(avgComments.toFixed(1)),
        videosPerMonth: parseFloat(videosPerMonth.toFixed(1)),
        relevantVideos,
        qualityScore,
        notes: notes.join(', ') || 'Meets criteria',
      });

      console.log(`  ✅ Qualified (Grade ${qualityScore}): ${engagementRatio.toFixed(1)}% engagement`);

    } catch (error) {
      console.log(`  ⚠️ Error analyzing channel: ${error}`);
      disqualified.push({
        channelId,
        channelName: data.videos[0]?.channelTitle || 'Unknown',
        subscribers: 0,
        reason: `API Error: ${error}`,
      });
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Sort qualified by quality score, then engagement
  qualified.sort((a, b) => {
    const scoreOrder = { A: 0, B: 1, C: 2 };
    if (scoreOrder[a.qualityScore] !== scoreOrder[b.qualityScore]) {
      return scoreOrder[a.qualityScore] - scoreOrder[b.qualityScore];
    }
    return b.engagementRatio - a.engagementRatio;
  });

  const results: ProspectingResults = {
    searchQueries: SEARCH_QUERIES,
    runDate: new Date().toISOString(),
    qualified,
    disqualified,
    summary: {
      totalChannelsFound: channelMap.size,
      qualified: qualified.length,
      disqualified: disqualified.length,
      gradeA: qualified.filter(c => c.qualityScore === 'A').length,
      gradeB: qualified.filter(c => c.qualityScore === 'B').length,
      gradeC: qualified.filter(c => c.qualityScore === 'C').length,
    },
  };

  // Save results
  saveResult(results, 'prospects', 'qualified_channels', 'pm-tools-outreach');

  console.log('\n========== PROSPECTING COMPLETE ==========');
  console.log(`Total channels found: ${results.summary.totalChannelsFound}`);
  console.log(`Qualified: ${results.summary.qualified} (A: ${results.summary.gradeA}, B: ${results.summary.gradeB}, C: ${results.summary.gradeC})`);
  console.log(`Disqualified: ${results.summary.disqualified}`);
  console.log('\nResults saved to: results/prospects/pm-tools-outreach.json\n');

  return results;
}

// Run if called directly
runProspecting().catch(console.error);
