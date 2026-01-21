/**
 * YouTube Outreach Prospecting v2
 * Stricter filters: English-only, PM tool focus, no Notion-only channels
 */

import { searchVideos, getChannel, getChannelVideos } from './index.js';
import { saveResult } from './core/storage.js';

interface RelevantVideo {
  title: string;
  url: string;
  views: number;
  likes: number;
  comments: number;
  publishedAt: string;
}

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
  relevantVideoCount: number;
  relevantVideoTitles: string[];
  channelDescription: string;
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
  filters: {
    minSubscribers: number;
    maxSubscribers: number;
    minEngagement: number;
    minLikeRatio: number;
    minComments: number;
    maxVideosPerMonth: number;
    minRelevantVideos: number;
  };
  qualified: ChannelProspect[];
  disqualified: DisqualifiedChannel[];
  summary: {
    totalChannelsFound: number;
    qualified: number;
    disqualified: number;
    gradeA: number;
    gradeB: number;
    gradeC: number;
    disqualifyReasons: Record<string, number>;
  };
}

// PM tool focused searches - NO Notion
const SEARCH_QUERIES = [
  'clickup review',
  'clickup tutorial',
  'monday.com review',
  'monday.com tutorial',
  'asana review',
  'asana tutorial',
  'asana vs monday',
  'clickup vs monday',
  'clickup vs asana',
  'jira tutorial',
  'jira review',
  'best project management software',
  'project management tools comparison',
  'project management app review',
  'task management software review',
  'team collaboration tools review',
];

// Keywords that indicate relevant PM content
const PM_KEYWORDS = [
  'clickup', 'monday', 'asana', 'jira', 'trello', 'basecamp', 'wrike',
  'smartsheet', 'teamwork', 'project management', 'task management',
  'pm tool', 'pm software', 'work management'
];

// Keywords that indicate Notion-only focus
const NOTION_KEYWORDS = ['notion', 'second brain', 'pkm', 'personal knowledge'];

// Keywords that indicate student/academic focus
const STUDENT_KEYWORDS = ['study', 'student', 'university', 'college', 'school', 'exam', 'gpa', 'homework'];

// Non-Latin character patterns (Hindi, Chinese, Arabic, etc.)
const NON_LATIN_REGEX = /[\u0900-\u097F\u4E00-\u9FFF\u0600-\u06FF\u0980-\u09FF\u0A00-\u0A7F\u3040-\u30FF\u1100-\u11FF\uAC00-\uD7AF]/;

function hasNonLatinCharacters(text: string): boolean {
  return NON_LATIN_REGEX.test(text);
}

function isEnglishChannel(channelName: string, description: string, videoTitles: string[]): boolean {
  // Check channel name
  if (hasNonLatinCharacters(channelName)) return false;

  // Check video titles
  const nonLatinTitles = videoTitles.filter(t => hasNonLatinCharacters(t));
  if (nonLatinTitles.length > videoTitles.length * 0.3) return false; // >30% non-Latin titles

  return true;
}

function countRelevantVideos(videoTitles: string[]): { count: number; titles: string[] } {
  const lowerTitles = videoTitles.map(t => t.toLowerCase());
  const relevantTitles: string[] = [];

  for (let i = 0; i < videoTitles.length; i++) {
    const lower = lowerTitles[i];
    const hasPmKeyword = PM_KEYWORDS.some(kw => lower.includes(kw));
    if (hasPmKeyword) {
      relevantTitles.push(videoTitles[i]);
    }
  }

  return { count: relevantTitles.length, titles: relevantTitles };
}

function isNotionOnlyChannel(videoTitles: string[]): boolean {
  const lowerTitles = videoTitles.map(t => t.toLowerCase());

  let notionCount = 0;
  let pmCount = 0;

  for (const title of lowerTitles) {
    if (NOTION_KEYWORDS.some(kw => title.includes(kw))) notionCount++;
    if (PM_KEYWORDS.filter(kw => !NOTION_KEYWORDS.includes(kw)).some(kw => title.includes(kw))) pmCount++;
  }

  // If >70% Notion and <2 PM tool videos, it's Notion-only
  return notionCount > videoTitles.length * 0.7 && pmCount < 2;
}

function isStudentChannel(channelName: string, description: string, videoTitles: string[]): boolean {
  const allText = (channelName + ' ' + description + ' ' + videoTitles.join(' ')).toLowerCase();
  const studentMatches = STUDENT_KEYWORDS.filter(kw => allText.includes(kw));
  return studentMatches.length >= 3;
}

function calculateChannelAge(publishedAt: string): number {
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
  videosPerMonth: number,
  relevantVideoCount: number
): 'A' | 'B' | 'C' | null {
  // Must meet minimum thresholds
  if (engagementRatio < 5 || likeRatio < 2 || avgComments < 5) return null;

  // Grade A: >10% engagement, 3+ relevant videos, quality over quantity
  if (engagementRatio > 10 && relevantVideoCount >= 3 && videosPerMonth < 10) {
    return 'A';
  }

  // Grade B: 5-10% engagement, 2+ relevant videos
  if (engagementRatio >= 5 && relevantVideoCount >= 2) {
    return 'B';
  }

  // Grade C: Meets minimum, but borderline
  if (relevantVideoCount >= 2) {
    return 'C';
  }

  return null;
}

export async function runProspectingV2(): Promise<ProspectingResults> {
  console.log('\n🔍 Starting YouTube Outreach Prospecting v2...\n');
  console.log('Filters: English-only, PM tools focus, no Notion-only, no students\n');

  const channelMap = new Map<string, { videos: { title: string; channelTitle: string; videoId: string }[] }>();
  const disqualifyReasons: Record<string, number> = {};

  function addDisqualifyReason(reason: string) {
    disqualifyReasons[reason] = (disqualifyReasons[reason] || 0) + 1;
  }

  // Step 1: Run all searches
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
      console.log(`  ⚠️ Search failed: ${error}`);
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

    // Quick pre-filter: check channel name for non-Latin characters
    if (hasNonLatinCharacters(channelTitle)) {
      disqualified.push({
        channelId,
        channelName: channelTitle,
        subscribers: 0,
        reason: 'Non-English: Non-Latin characters in channel name',
      });
      addDisqualifyReason('Non-English');
      continue;
    }

    console.log(`[${processed}/${channelMap.size}] ${channelTitle}`);

    try {
      // Get channel details
      const channel = await getChannel(channelId, { save: false });
      const subscribers = parseInt(channel.statistics.subscriberCount, 10);
      const totalVideos = parseInt(channel.statistics.videoCount, 10);
      const description = channel.description || '';

      // Filter: 1K - 100K subscribers
      if (subscribers < 1000) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Too small: ${subscribers.toLocaleString()} subs` });
        addDisqualifyReason('Too small');
        console.log(`  ❌ Too small: ${subscribers.toLocaleString()} subs`);
        continue;
      }

      if (subscribers > 100000) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Too large: ${subscribers.toLocaleString()} subs` });
        addDisqualifyReason('Too large');
        console.log(`  ❌ Too large: ${subscribers.toLocaleString()} subs`);
        continue;
      }

      // Get channel age and check for content farm
      const channelAgeMonths = calculateChannelAge(channel.publishedAt);
      const videosPerMonth = totalVideos / channelAgeMonths;

      if (videosPerMonth > 30) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Content farm: ${videosPerMonth.toFixed(1)} vids/month` });
        addDisqualifyReason('Content farm');
        console.log(`  ❌ Content farm: ${videosPerMonth.toFixed(1)} vids/month`);
        continue;
      }

      // Get recent videos for analysis
      const recentVideos = await getChannelVideos(channelId, { maxResults: 20, save: false });

      if (recentVideos.length === 0) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: 'No recent videos' });
        addDisqualifyReason('No videos');
        continue;
      }

      const videoTitles = recentVideos.map(v => v.title);

      // Check English-only
      if (!isEnglishChannel(channel.title, description, videoTitles)) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: 'Non-English: Non-Latin video titles' });
        addDisqualifyReason('Non-English');
        console.log(`  ❌ Non-English content`);
        continue;
      }

      // Check for Notion-only
      if (isNotionOnlyChannel(videoTitles)) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: 'Notion-only: >70% Notion content' });
        addDisqualifyReason('Notion-only');
        console.log(`  ❌ Notion-only channel`);
        continue;
      }

      // Check for student/academic focus
      if (isStudentChannel(channel.title, description, videoTitles)) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: 'Student/academic focus' });
        addDisqualifyReason('Student focus');
        console.log(`  ❌ Student/academic focus`);
        continue;
      }

      // Count relevant PM tool videos
      const { count: relevantVideoCount, titles: relevantTitles } = countRelevantVideos(videoTitles);

      if (relevantVideoCount < 2) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Only ${relevantVideoCount} relevant PM videos (need 2+)` });
        addDisqualifyReason('Not enough PM content');
        console.log(`  ❌ Only ${relevantVideoCount} PM tool videos`);
        continue;
      }

      // Calculate engagement metrics
      const viewsList = recentVideos.map(v => parseInt(v.statistics.viewCount, 10));
      const likesList = recentVideos.map(v => parseInt(v.statistics.likeCount, 10));
      const commentsList = recentVideos.map(v => parseInt(v.statistics.commentCount, 10));

      const avgRecentViews = viewsList.reduce((a, b) => a + b, 0) / viewsList.length;
      const avgLikes = likesList.reduce((a, b) => a + b, 0) / likesList.length;
      const avgComments = commentsList.reduce((a, b) => a + b, 0) / commentsList.length;

      const engagementRatio = (avgRecentViews / subscribers) * 100;
      const likeRatio = avgRecentViews > 0 ? (avgLikes / avgRecentViews) * 100 : 0;

      // Check engagement thresholds
      if (engagementRatio < 5) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Low engagement: ${engagementRatio.toFixed(1)}% (need 5%+)` });
        addDisqualifyReason('Low engagement');
        console.log(`  ❌ Low engagement: ${engagementRatio.toFixed(1)}%`);
        continue;
      }

      if (likeRatio < 2) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Low like ratio: ${likeRatio.toFixed(1)}% (need 2%+)` });
        addDisqualifyReason('Low likes');
        console.log(`  ❌ Low like ratio: ${likeRatio.toFixed(1)}%`);
        continue;
      }

      if (avgComments < 5) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: `Low comments: ${avgComments.toFixed(1)} avg (need 5+)` });
        addDisqualifyReason('Low comments');
        console.log(`  ❌ Low comments: ${avgComments.toFixed(1)} avg`);
        continue;
      }

      // Calculate quality score
      const qualityScore = calculateQualityScore(engagementRatio, likeRatio, avgComments, videosPerMonth, relevantVideoCount);

      if (!qualityScore) {
        disqualified.push({ channelId, channelName: channel.title, subscribers, reason: 'Did not meet quality threshold' });
        addDisqualifyReason('Quality threshold');
        continue;
      }

      // Build notes
      const notes: string[] = [];
      if (qualityScore === 'A') notes.push('Top tier');
      if (avgComments > 20) notes.push('Active community');
      if (videosPerMonth < 5) notes.push('Quality > quantity');
      if (relevantVideoCount >= 5) notes.push('PM tool specialist');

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
        relevantVideoCount,
        relevantVideoTitles: relevantTitles.slice(0, 5),
        channelDescription: description.substring(0, 300),
        qualityScore,
        notes: notes.join(', ') || 'Meets criteria',
      });

      console.log(`  ✅ Grade ${qualityScore}: ${engagementRatio.toFixed(1)}% eng, ${relevantVideoCount} PM vids`);

    } catch (error) {
      console.log(`  ⚠️ Error: ${error}`);
      disqualified.push({ channelId, channelName: channelTitle, subscribers: 0, reason: `API Error` });
      addDisqualifyReason('API Error');
    }

    // Rate limit protection
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Sort by quality score, then engagement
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
    filters: {
      minSubscribers: 1000,
      maxSubscribers: 100000,
      minEngagement: 5,
      minLikeRatio: 2,
      minComments: 5,
      maxVideosPerMonth: 30,
      minRelevantVideos: 2,
    },
    qualified,
    disqualified,
    summary: {
      totalChannelsFound: channelMap.size,
      qualified: qualified.length,
      disqualified: disqualified.length,
      gradeA: qualified.filter(c => c.qualityScore === 'A').length,
      gradeB: qualified.filter(c => c.qualityScore === 'B').length,
      gradeC: qualified.filter(c => c.qualityScore === 'C').length,
      disqualifyReasons,
    },
  };

  // Save JSON
  saveResult(results, 'prospects', 'qualified_channels_v2', 'pm-tools-outreach-v2');

  // Generate markdown
  let md = '# YouTube Outreach Prospects v2 - PM Tools\n\n';
  md += `**Generated:** ${results.runDate.split('T')[0]}\n`;
  md += `**Total Qualified:** ${qualified.length} channels\n\n`;
  md += '**Filters Applied:**\n';
  md += '- English-only channels\n';
  md += '- 5K-100K subscribers\n';
  md += '- 5%+ engagement, 2%+ likes, 5+ comments avg\n';
  md += '- 2+ PM tool videos (ClickUp, Monday, Asana, Jira)\n';
  md += '- No Notion-only, no students, no content farms\n\n';
  md += '---\n\n';

  if (qualified.filter(c => c.qualityScore === 'A').length > 0) {
    md += `## 🏆 GRADE A (${qualified.filter(c => c.qualityScore === 'A').length})\n\n`;
    md += '| Channel | Subs | Engagement | Likes | Comments | PM Vids | Sample Content |\n';
    md += '|---------|------|------------|-------|----------|---------|----------------|\n';
    qualified.filter(c => c.qualityScore === 'A').forEach(c => {
      const sample = c.relevantVideoTitles[0]?.substring(0, 40) || '';
      md += `| [${c.channelName}](https://youtube.com/channel/${c.channelId}) | ${(c.subscribers/1000).toFixed(1)}K | ${c.engagementRatio}% | ${c.likeRatio}% | ${c.avgComments} | ${c.relevantVideoCount} | ${sample}... |\n`;
    });
    md += '\n';
  }

  if (qualified.filter(c => c.qualityScore === 'B').length > 0) {
    md += `## ⭐ GRADE B (${qualified.filter(c => c.qualityScore === 'B').length})\n\n`;
    md += '| Channel | Subs | Engagement | Likes | Comments | PM Vids | Sample Content |\n';
    md += '|---------|------|------------|-------|----------|---------|----------------|\n';
    qualified.filter(c => c.qualityScore === 'B').forEach(c => {
      const sample = c.relevantVideoTitles[0]?.substring(0, 40) || '';
      md += `| [${c.channelName}](https://youtube.com/channel/${c.channelId}) | ${(c.subscribers/1000).toFixed(1)}K | ${c.engagementRatio}% | ${c.likeRatio}% | ${c.avgComments} | ${c.relevantVideoCount} | ${sample}... |\n`;
    });
    md += '\n';
  }

  if (qualified.filter(c => c.qualityScore === 'C').length > 0) {
    md += `## 📋 GRADE C (${qualified.filter(c => c.qualityScore === 'C').length})\n\n`;
    md += '| Channel | Subs | Engagement | Likes | Comments | PM Vids |\n';
    md += '|---------|------|------------|-------|----------|--------|\n';
    qualified.filter(c => c.qualityScore === 'C').forEach(c => {
      md += `| [${c.channelName}](https://youtube.com/channel/${c.channelId}) | ${(c.subscribers/1000).toFixed(1)}K | ${c.engagementRatio}% | ${c.likeRatio}% | ${c.avgComments} | ${c.relevantVideoCount} |\n`;
    });
    md += '\n';
  }

  md += '---\n\n';
  md += '## Disqualification Summary\n\n';
  md += '| Reason | Count |\n';
  md += '|--------|-------|\n';
  Object.entries(disqualifyReasons).sort((a, b) => b[1] - a[1]).forEach(([reason, count]) => {
    md += `| ${reason} | ${count} |\n`;
  });

  const { writeFileSync } = await import('fs');
  writeFileSync('results/prospects/pm-tools-outreach-v2.md', md);

  console.log('\n========== PROSPECTING v2 COMPLETE ==========');
  console.log(`Total channels scanned: ${results.summary.totalChannelsFound}`);
  console.log(`Qualified: ${results.summary.qualified} (A: ${results.summary.gradeA}, B: ${results.summary.gradeB}, C: ${results.summary.gradeC})`);
  console.log(`Disqualified: ${results.summary.disqualified}`);
  console.log('\nDisqualification breakdown:');
  Object.entries(disqualifyReasons).sort((a, b) => b[1] - a[1]).forEach(([reason, count]) => {
    console.log(`  ${reason}: ${count}`);
  });
  console.log('\nResults saved to:');
  console.log('  - results/prospects/pm-tools-outreach-v2.json');
  console.log('  - results/prospects/pm-tools-outreach-v2.md\n');

  return results;
}

// Run
runProspectingV2().catch(console.error);
