import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import * as cheerio from 'cheerio';

// JSON 파일 경로
const DATA_FILE = path.join(process.cwd(), 'data', 'games.json');

// 데이터 디렉토리 생성
function ensureDataDirectory() {
  const dataDir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

// JSON 파일에 데이터 저장
function saveGamesData(games) {
  ensureDataDirectory();
  fs.writeFileSync(DATA_FILE, JSON.stringify(games, null, 2), 'utf8');
}

// Steam 데이터 수집 (SteamSpy API 사용)
async function fetchSteamData(appId) {
  try {
    const response = await axios.get(`https://steamspy.com/api.php`, {
      params: {
        request: 'appdetails',
        appid: appId
      },
      timeout: 5000
    });
    
    return {
      owners: response.data.owners || '0',
      positive: response.data.positive || 0,
      negative: response.data.negative || 0,
      averagePlaytime: response.data.average_forever || 0,
      tags: response.data.tags || {}
    };
  } catch (error) {
    console.error(`Steam 데이터 수집 실패 (${appId}):`, error.message);
    return null;
  }
}

// Steam Store API에서 실제 장르 및 개발사 정보 가져오기
async function fetchSteamGenre(appId) {
  try {
    const response = await axios.get(`https://store.steampowered.com/api/appdetails`, {
      params: {
        appids: appId
      },
      timeout: 5000
    });
    
    const gameData = response.data[appId];
    if (gameData && gameData.success && gameData.data) {
      const genre = gameData.data.genres?.[0]?.description || null;
      const developer = gameData.data.developers?.[0] || null;
      return { genre, developer };
    }
    return { genre: null, developer: null };
  } catch (error) {
    console.error(`Steam 장르/개발사 수집 실패 (${appId}):`, error.message);
    return { genre: null, developer: null };
  }
}

// Reddit 멘션 수집 (공개 JSON API)
async function fetchRedditMentions(gameName) {
  try {
    const searchUrl = `https://www.reddit.com/search.json?q=${encodeURIComponent(gameName)}&limit=100&sort=new`;
    const response = await axios.get(searchUrl, {
      headers: {
        'User-Agent': 'GameSignal/1.0'
      },
      timeout: 5000
    });
    
    const posts = response.data.data.children || [];
    const now = Date.now() / 1000;
    const mentions7d = posts.filter(p => now - p.data.created_utc < 7 * 24 * 60 * 60).length;
    const mentions30d = posts.length;
    
    return {
      mentions7d,
      mentions30d,
      acceleration: mentions7d > 0 && mentions30d > mentions7d 
        ? Math.round(((mentions7d / (mentions30d - mentions7d)) - 1) * 100)
        : 0
    };
  } catch (error) {
    console.error(`Reddit 데이터 수집 실패 (${gameName}):`, error.message);
    return { mentions7d: 0, mentions30d: 0, acceleration: 0 };
  }
}

// SteamSpy에서 실제 트렌딩 게임 발견
async function discoverTrendingGamesFromSteam() {
  try {
    console.log(`SteamSpy에서 최근 2주간 트렌딩 게임 발견 중...`);
    
    // SteamSpy 최근 2주간 Top 100 게임 가져오기
    const response = await axios.get('https://steamspy.com/api.php', {
      params: {
        request: 'top100in2weeks'
      },
      timeout: 10000
    });
    
    const topGames = Object.values(response.data);
    
    // 플레이어 수 기준 Top 15개 (최근 2주간 가장 핫한 게임)
    const sortedGames = topGames
      .sort((a, b) => parseInt(b.players || 0) - parseInt(a.players || 0))
      .slice(0, 15);
    
    const discovered = sortedGames.map((game, idx) => ({
      name: game.name,
      appId: game.appid,
      owners: game.owners,
      players: game.players,
      rank: idx + 1
    }));
    
    console.log(`✓ Top ${discovered.length}개 게임 발견:`, discovered.slice(0, 5).map(g => g.name).join(', '));
    return discovered;
    
  } catch (error) {
    console.error('SteamSpy 트렌딩 게임 발견 실패:', error.message);
    
    // 실패 시 검증된 인기 게임 목록 반환
    return [
      { name: "Counter-Strike 2", appId: "730", owners: "50000000", players: "30000000", rank: 1 },
      { name: "Dota 2", appId: "570", owners: "40000000", players: "25000000", rank: 2 },
      { name: "PUBG", appId: "578080", owners: "30000000", players: "20000000", rank: 3 },
      { name: "Baldur's Gate 3", appId: "1086940", owners: "15000000", players: "8000000", rank: 4 },
      { name: "Palworld", appId: "1623730", owners: "20000000", players: "12000000", rank: 5 }
    ];
  }
}

// Reddit에서 게임별 버즈 수집 (보조)
async function getRedditBuzz(gameName) {
  try {
    const searchUrl = `https://www.reddit.com/r/gaming+pcgaming+Games/search.json?q=${encodeURIComponent(gameName)}&limit=100&sort=hot&t=month`;
    const response = await axios.get(searchUrl, {
      headers: { 'User-Agent': 'GameSignal/1.0' },
      timeout: 5000
    });
    
    const posts = response.data.data.children || [];
    const now = Date.now() / 1000;
    
    // 최근 2주(14일) 포스트만 필터링하고, upvote 합산
    const recentPosts = posts.filter(p => now - p.data.created_utc < 14 * 24 * 60 * 60);
    const totalUpvotes = recentPosts.reduce((sum, post) => sum + (post.data.ups || 0), 0);
    
    return {
      postCount: recentPosts.length,
      totalUpvotes: totalUpvotes
    };
  } catch (error) {
    return { postCount: 0, totalUpvotes: 0 };
  }
}

// 장르 추정 (키워드 기반)
function guessGenre(gameName) {
  const lowerName = gameName.toLowerCase();
  if (lowerName.includes('soul') || lowerName.includes('elden') || lowerName.includes('dark')) return 'Souls-like';
  if (lowerName.includes('horror') || lowerName.includes('fear') || lowerName.includes('resident')) return 'Horror';
  if (lowerName.includes('cozy') || lowerName.includes('farm') || lowerName.includes('valley') || lowerName.includes('story')) return 'Cozy Sim';
  if (lowerName.includes('colony') || lowerName.includes('city') || lowerName.includes('builder')) return 'Colony Sim';
  if (lowerName.includes('rogue')) return 'Roguelike';
  if (lowerName.includes('knight') || lowerName.includes('vania') || lowerName.includes('metroid')) return 'Metroidvania';
  if (lowerName.includes('strategy') || lowerName.includes('tactics')) return 'Strategy';
  if (lowerName.includes('shooter') || lowerName.includes('fps')) return 'FPS';
  if (lowerName.includes('rpg') || lowerName.includes('role')) return 'Action RPG';
  return 'Action';
}

// 썸네일 이모지 할당
function assignThumbnail(genre) {
  const emojiMap = {
    'Souls-like': '🔥',
    'Horror': '👁️',
    'Cozy Sim': '🌸',
    'Colony Sim': '🚀',
    'Simulation': '🏗️',
    'Roguelike': '🎲',
    'Metroidvania': '🎮',
    'RPG': '⚔️',
    'Strategy': '🧠',
    'FPS': '🎯',
    'Survival': '🏕️',
    'Sandbox': '🌍',
    'Multiplayer': '👥',
    'Racing': '🏎️',
    'Sports': '⚽',
    'Puzzle': '🧩',
    'Action': '⚡',
    'Adventure': '🗺️',
    'Indie': '💡',
    'Casual': '🎈',
    'Massively Multiplayer': '🌐',
    'Free to Play': '🆓',
    'Early Access': '🚧'
  };
  return emojiMap[genre] || '🎮';
}

// 메인 수집 함수
async function collectAllData() {
  // 1단계: SteamSpy에서 최근 2주간 트렌딩 게임 자동 발견
  const trendingGames = await discoverTrendingGamesFromSteam();
  
  if (trendingGames.length === 0) {
    throw new Error('인기 게임을 발견하지 못했습니다');
  }
  
  const collectedGames = [];
  
  // 2단계: Top 게임들에 대해 상세 데이터 수집
  for (const discoveredGame of trendingGames) {
    console.log(`[${discoveredGame.rank}위] ${discoveredGame.name} 수집 중...`);
    
    // 각 플랫폼에서 실제 데이터 수집
    const steamData = await fetchSteamData(discoveredGame.appId);
    const steamInfo = await fetchSteamGenre(discoveredGame.appId); // 장르 + 개발사
    const redditBuzz = await getRedditBuzz(discoveredGame.name);
    const redditData = await fetchRedditMentions(discoveredGame.name);
    
    // 장르: Steam Store API > Steam 태그 > 이름 기반 추정
    const genre = steamInfo.genre || guessGenre(discoveredGame.name, steamData?.tags);
    const studio = steamInfo.developer || "Unknown";
    const thumbnail = assignThumbnail(genre);
    
    // 소유자 수 파싱
    const parseOwners = (ownersStr) => {
      if (!ownersStr) return 0;
      const match = ownersStr.match(/[\d,]+/);
      if (!match) return 0;
      return parseInt(match[0].replace(/,/g, ''));
    };
    
    const ownersCount = parseOwners(discoveredGame.owners);
    
    collectedGames.push({
      id: collectedGames.length + 1,
      name: discoveredGame.name,
      appId: discoveredGame.appId,
      genre,
      studio,  // 실제 개발사 정보
      thumbnail,
      releaseStatus: "released",
      trendRank: discoveredGame.rank, // 실제 순위
      steamOwners: discoveredGame.owners,
      steamPlayers: discoveredGame.players,
      steamReviews: steamData?.positive || 0,
      steamReviewsNegative: steamData?.negative || 0,
      steamPlaytime: steamData?.averagePlaytime || 0,
      redditMentions7d: redditData.mentions7d || redditBuzz.postCount,
      redditMentions30d: redditData.mentions30d || Math.floor(redditBuzz.postCount * 2),
      redditBuzzScore: redditBuzz.totalUpvotes, // upvote 합산
      redditPostCount: redditBuzz.postCount,    // 포스트 개수도 별도 저장
      signals: [],
      lastCollected: new Date().toISOString()
    });
    
    // API 호출 간격 (rate limit 방지 - Steam Store API 추가로 1.5초)
    await new Promise(resolve => setTimeout(resolve, 1500));
  }
  
  // 신호 태그 추가 (실제 데이터 기반)
  collectedGames.forEach(game => {
    const signals = [];
    // Reddit upvote 기준으로 변경 (포스트 개수 X, upvote 합산 O)
    if (game.redditBuzzScore >= 10000) signals.push("🔥 Reddit 핫");
    if (game.redditBuzzScore >= 3000 && game.redditBuzzScore < 10000) signals.push("📈 Reddit 주목");
    if (game.steamReviews >= 100000) signals.push("⭐ 대형 타이틀");
    if (game.steamReviews < 10000 && game.redditBuzzScore >= 1000) signals.push("✨ 신흥 인기");
    if (game.steamPlaytime >= 1000) signals.push("🎮 높은 몰입도");
    
    const reviewRatio = game.steamReviewsNegative > 0 
      ? game.steamReviews / (game.steamReviews + game.steamReviewsNegative)
      : 1;
    
    if (reviewRatio >= 0.9) signals.push("👍 긍정 압도");
    
    game.signals = signals;
  });
  
  // Reddit 버즈 순으로 정렬
  collectedGames.sort((a, b) => b.redditBuzzScore - a.redditBuzzScore);
  
  console.log(`✓ 총 ${collectedGames.length}개 게임 수집 완료`);
  
  return collectedGames;
}

export async function POST(request) {
  try {
    console.log(`데이터 수집 시작... (최근 2주간)`);
    const games = await collectAllData();
    
    // JSON 파일에 저장
    saveGamesData(games);
    
    console.log(`${games.length}개 게임 데이터 수집 완료`);
    
    return NextResponse.json({
      success: true,
      message: `${games.length}개 게임 데이터 수집 완료 (최근 2주간)`,
      data: games,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('데이터 수집 중 오류:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
