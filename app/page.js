'use client';

import React, { useState } from 'react';

// ============================================
// 가속도 계산 유틸리티 함수들
// ============================================

const calculateSignalScore = (game) => {
  const weights = {
    wishlistGrowth: 0.30,
    redditMentions: 0.20,
    twitchViewers: 0.15,
    googleTrends: 0.15,
    sentiment: 0.10,
    crossPlatform: 0.10
  };
  
  const normalize = (value, max) => Math.min((value / max) * 100, 100);
  
  const scores = {
    wishlistGrowth: normalize(game.wishlistAcceleration, 500),
    redditMentions: normalize(game.redditAcceleration, 300),
    twitchViewers: normalize(game.twitchGrowth, 200),
    googleTrends: normalize(game.googleTrendsGrowth, 150),
    sentiment: game.sentiment,
    crossPlatform: game.crossPlatformSignal ? 100 : 0
  };
  
  return Math.round(
    Object.keys(weights).reduce((total, key) => total + scores[key] * weights[key], 0)
  );
};

const getSignalGrade = (score) => {
  if (score >= 80) return { grade: 'HOT', color: 'red', emoji: '🔴', action: '48시간 내 검토' };
  if (score >= 60) return { grade: 'RISING', color: 'orange', emoji: '🟠', action: '주간 리포트 포함' };
  if (score >= 40) return { grade: 'WATCH', color: 'yellow', emoji: '🟡', action: '관찰 리스트' };
  return { grade: 'NORMAL', color: 'gray', emoji: '⚪', action: '자동 모니터링' };
};

// ============================================
// 샘플 데이터
// ============================================

const sampleGames = [
  {
    id: 1,
    name: "Whispers in Static",
    studio: "Liminal Works",
    genre: "Horror",
    releaseStatus: "coming_soon",
    releaseDate: "2025-03-15",
    wishlistCurrent: 28000,
    wishlistWeekAgo: 12000,
    wishlistMonthAgo: 8000,
    wishlistVelocity: 133,
    wishlistAcceleration: 245,
    redditMentions7d: 723,
    redditMentions30d: 156,
    redditAcceleration: 312,
    twitchViewers: 4200,
    twitchGrowth: 180,
    googleTrendsGrowth: 95,
    sentiment: 89,
    sentimentChange: 15,
    reviews: 834,
    reviewsGrowth: 315,
    crossPlatformSignal: true,
    thumbnail: "👁️",
    signals: ["🚀 가속도 급등", "📈 Reddit 폭발", "✨ 신규 발견"],
    firstDetected: "2일 전",
    dailyData: [120, 145, 180, 210, 340, 580, 890, 1200, 1800, 2400, 3200, 4800, 7200, 9500]
  },
  {
    id: 2,
    name: "Hollow Depths",
    studio: "Moonveil Studios",
    genre: "Metroidvania",
    releaseStatus: "coming_soon",
    releaseDate: "2025-04-20",
    wishlistCurrent: 89000,
    wishlistWeekAgo: 45000,
    wishlistMonthAgo: 28000,
    wishlistVelocity: 98,
    wishlistAcceleration: 156,
    redditMentions7d: 342,
    redditMentions30d: 180,
    redditAcceleration: 89,
    twitchViewers: 15420,
    twitchGrowth: 120,
    googleTrendsGrowth: 78,
    sentiment: 87,
    sentimentChange: 12,
    reviews: 2847,
    reviewsGrowth: 219,
    crossPlatformSignal: true,
    thumbnail: "🎮",
    signals: ["🚀 가속도 급등", "👀 위시리스트 급증"],
    firstDetected: "5일 전",
    dailyData: [800, 850, 920, 1100, 1400, 1900, 2600, 3200, 4100, 5200, 6800, 8500, 10200, 12000]
  },
  {
    id: 3,
    name: "Starforge Colony",
    studio: "Unknown",
    genre: "Colony Sim",
    releaseStatus: "coming_soon",
    releaseDate: "2025-05-01",
    wishlistCurrent: 45000,
    wishlistWeekAgo: 32000,
    wishlistMonthAgo: 25000,
    wishlistVelocity: 41,
    wishlistAcceleration: 78,
    redditMentions7d: 189,
    redditMentions30d: 120,
    redditAcceleration: 58,
    twitchViewers: 8930,
    twitchGrowth: 65,
    googleTrendsGrowth: 42,
    sentiment: 92,
    sentimentChange: 8,
    reviews: 1205,
    reviewsGrowth: 164,
    crossPlatformSignal: false,
    thumbnail: "🚀",
    signals: ["✨ 신규 발견", "⭐ 고평가"],
    firstDetected: "1주 전",
    dailyData: [500, 520, 560, 610, 680, 750, 840, 920, 1050, 1180, 1320, 1480, 1650, 1850]
  },
  {
    id: 4,
    name: "Blade Nomad",
    studio: "Iron Petal Games",
    genre: "Action RPG",
    releaseStatus: "released",
    releaseDate: "2025-01-10",
    wishlistCurrent: 156000,
    wishlistWeekAgo: 142000,
    wishlistMonthAgo: 125000,
    wishlistVelocity: 10,
    wishlistAcceleration: -15,
    redditMentions7d: 567,
    redditMentions30d: 620,
    redditAcceleration: -8,
    twitchViewers: 22100,
    twitchGrowth: 25,
    googleTrendsGrowth: 12,
    sentiment: 74,
    sentimentChange: -5,
    reviews: 5621,
    reviewsGrowth: 81,
    crossPlatformSignal: false,
    thumbnail: "⚔️",
    signals: ["📉 감성 하락"],
    firstDetected: "3주 전",
    dailyData: [4500, 4600, 4550, 4700, 4650, 4800, 4750, 4900, 4850, 5000, 5100, 5050, 5200, 5150]
  },
  {
    id: 5,
    name: "Echoes of Ember",
    studio: "First Light Interactive",
    genre: "Souls-like",
    releaseStatus: "coming_soon",
    releaseDate: "2025-06-15",
    wishlistCurrent: 15000,
    wishlistWeekAgo: 4500,
    wishlistMonthAgo: 1200,
    wishlistVelocity: 233,
    wishlistAcceleration: 420,
    redditMentions7d: 89,
    redditMentions30d: 12,
    redditAcceleration: 642,
    twitchViewers: 1200,
    twitchGrowth: 340,
    googleTrendsGrowth: 280,
    sentiment: 94,
    sentimentChange: 0,
    reviews: 0,
    reviewsGrowth: 0,
    crossPlatformSignal: true,
    thumbnail: "🔥",
    signals: ["🚀 가속도 급등", "📈 Reddit 폭발", "✨ 신규 발견", "⭐ 고평가"],
    firstDetected: "3일 전",
    dailyData: [50, 65, 85, 120, 180, 290, 480, 750, 1100, 1600, 2300, 3200, 4500, 6200]
  },
  {
    id: 6,
    name: "Cloud Garden",
    studio: "Serene Dev",
    genre: "Cozy Sim",
    releaseStatus: "coming_soon",
    releaseDate: "2025-04-01",
    wishlistCurrent: 32000,
    wishlistWeekAgo: 18000,
    wishlistMonthAgo: 12000,
    wishlistVelocity: 78,
    wishlistAcceleration: 95,
    redditMentions7d: 156,
    redditMentions30d: 85,
    redditAcceleration: 84,
    twitchViewers: 3500,
    twitchGrowth: 92,
    googleTrendsGrowth: 68,
    sentiment: 96,
    sentimentChange: 2,
    reviews: 245,
    reviewsGrowth: 120,
    crossPlatformSignal: true,
    thumbnail: "🌸",
    signals: ["✨ 신규 발견", "⭐ 고평가"],
    firstDetected: "6일 전",
    dailyData: [300, 350, 420, 510, 620, 780, 950, 1150, 1400, 1700, 2050, 2450, 2900, 3400]
  }
];

const genreBuzzData = [
  { genre: "Souls-like", mentions7d: 12400, mentions30d: 8200, acceleration: 51, trend: "up" },
  { genre: "Cozy Sim", mentions7d: 9800, mentions30d: 6100, acceleration: 61, trend: "up" },
  { genre: "Horror", mentions7d: 8900, mentions30d: 7200, acceleration: 24, trend: "up" },
  { genre: "Colony Sim", mentions7d: 7600, mentions30d: 6800, acceleration: 12, trend: "up" },
  { genre: "Metroidvania", mentions7d: 6200, mentions30d: 5900, acceleration: 5, trend: "stable" },
  { genre: "Action RPG", mentions7d: 15400, mentions30d: 16200, acceleration: -5, trend: "down" },
  { genre: "Roguelike", mentions7d: 11200, mentions30d: 12800, acceleration: -13, trend: "down" }
];

// ============================================
// 메인 컴포넌트
// ============================================

export default function Home() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedGame, setSelectedGame] = useState(null);
  const [timeRange, setTimeRange] = useState('7d');
  const [releaseFilter, setReleaseFilter] = useState('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [sortBy, setSortBy] = useState('signalScore');

  const gamesWithScores = sampleGames.map(game => ({
    ...game,
    signalScore: calculateSignalScore(game)
  }));

  const filteredGames = gamesWithScores
    .filter(game => {
      if (releaseFilter === 'coming_soon' && game.releaseStatus !== 'coming_soon') return false;
      if (releaseFilter === 'released' && game.releaseStatus !== 'released') return false;
      if (genreFilter !== 'all' && game.genre !== genreFilter) return false;
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'signalScore': return b.signalScore - a.signalScore;
        case 'acceleration': return b.wishlistAcceleration - a.wishlistAcceleration;
        case 'wishlist': return b.wishlistCurrent - a.wishlistCurrent;
        case 'sentiment': return b.sentiment - a.sentiment;
        default: return b.signalScore - a.signalScore;
      }
    });

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getAccelerationColor = (acc) => {
    if (acc >= 200) return 'text-red-400';
    if (acc >= 100) return 'text-orange-400';
    if (acc >= 50) return 'text-yellow-400';
    if (acc > 0) return 'text-green-400';
    return 'text-zinc-500';
  };

  const getAccelerationBg = (acc) => {
    if (acc >= 200) return 'bg-red-500/20 border-red-500/30';
    if (acc >= 100) return 'bg-orange-500/20 border-orange-500/30';
    if (acc >= 50) return 'bg-yellow-500/20 border-yellow-500/30';
    return 'bg-zinc-800/50 border-zinc-700/30';
  };

  // Overview 탭
  const OverviewTab = () => {
    const hotGames = gamesWithScores.filter(g => g.signalScore >= 80);
    const risingGames = gamesWithScores.filter(g => g.signalScore >= 60 && g.signalScore < 80);
    const acceleratingGames = gamesWithScores.filter(g => g.wishlistAcceleration >= 100);
    
    return (
      <div className="space-y-6">
        {/* 핵심 지표 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-red-900/30 to-red-950/30 border border-red-800/30 rounded-xl p-5">
            <div className="text-red-400 text-sm mb-1 flex items-center gap-1">
              🔴 HOT Signal
            </div>
            <div className="text-3xl font-bold text-white">{hotGames.length}</div>
            <div className="text-red-400/70 text-sm mt-1">즉시 검토 필요</div>
          </div>
          <div className="bg-gradient-to-br from-orange-900/30 to-orange-950/30 border border-orange-800/30 rounded-xl p-5">
            <div className="text-orange-400 text-sm mb-1 flex items-center gap-1">
              🟠 RISING
            </div>
            <div className="text-3xl font-bold text-white">{risingGames.length}</div>
            <div className="text-orange-400/70 text-sm mt-1">주목할 만함</div>
          </div>
          <div className="bg-gradient-to-br from-purple-900/30 to-purple-950/30 border border-purple-800/30 rounded-xl p-5">
            <div className="text-purple-400 text-sm mb-1 flex items-center gap-1">
              🚀 가속도 급등
            </div>
            <div className="text-3xl font-bold text-white">{acceleratingGames.length}</div>
            <div className="text-purple-400/70 text-sm mt-1">100%+ 가속</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
            <div className="text-zinc-500 text-sm mb-1">출시 예정 추적</div>
            <div className="text-3xl font-bold text-white">
              {gamesWithScores.filter(g => g.releaseStatus === 'coming_soon').length}
            </div>
            <div className="text-zinc-500 text-sm mt-1">게임</div>
          </div>
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
            <div className="text-zinc-500 text-sm mb-1">전체 모니터링</div>
            <div className="text-3xl font-bold text-white">4,247</div>
            <div className="text-zinc-500 text-sm mt-1">게임</div>
          </div>
        </div>

        {/* 가속도 급등 알림 배너 */}
        {acceleratingGames.length > 0 && (
          <div className="bg-gradient-to-r from-purple-900/40 via-pink-900/40 to-red-900/40 border border-purple-500/30 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="text-2xl animate-pulse">🚨</div>
              <div className="flex-1">
                <div className="text-white font-semibold">가속도 급등 감지!</div>
                <div className="text-purple-200/70 text-sm">
                  {acceleratingGames.map(g => g.name).join(', ')} - 위시리스트 증가 속도가 급격히 빨라지고 있습니다
                </div>
              </div>
              <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium transition-colors">
                상세 보기
              </button>
            </div>
          </div>
        )}

        {/* 메인 그리드 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Signal Score 기반 게임 리스트 */}
          <div className="lg:col-span-2 bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <span>🎯</span> Signal Score 순위
              </h2>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> HOT</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> RISING</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> WATCH</span>
              </div>
            </div>
            
            <div className="space-y-3">
              {filteredGames.slice(0, 6).map((game, index) => {
                const grade = getSignalGrade(game.signalScore);
                return (
                  <div
                    key={game.id}
                    onClick={() => setSelectedGame(game)}
                    className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border ${getAccelerationBg(game.wishlistAcceleration)} hover:scale-[1.01]`}
                  >
                    <div className="text-2xl font-bold text-zinc-600 w-8">
                      {index + 1}
                    </div>
                    <div className="text-3xl w-12 h-12 flex items-center justify-center bg-zinc-800/50 rounded-xl">
                      {game.thumbnail}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-semibold text-white">{game.name}</span>
                        {game.releaseStatus === 'coming_soon' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400">
                            출시 예정
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-zinc-500">{game.studio} · {game.genre}</div>
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {game.signals.slice(0, 3).map((signal, i) => (
                          <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-700/50 text-zinc-400">
                            {signal}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-center w-24 hidden sm:block">
                      <div className={`text-xl font-bold ${getAccelerationColor(game.wishlistAcceleration)}`}>
                        {game.wishlistAcceleration > 0 ? '+' : ''}{game.wishlistAcceleration}%
                      </div>
                      <div className="text-[10px] text-zinc-500">가속도</div>
                    </div>
                    <div className="text-center w-20">
                      <div className={`text-2xl font-bold ${
                        grade.color === 'red' ? 'text-red-400' :
                        grade.color === 'orange' ? 'text-orange-400' :
                        grade.color === 'yellow' ? 'text-yellow-400' : 'text-zinc-400'
                      }`}>
                        {game.signalScore}
                      </div>
                      <div className="text-[10px] text-zinc-500">{grade.emoji} {grade.grade}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 사이드바 */}
          <div className="space-y-6">
            {/* 장르별 버즈 */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <span className="text-purple-400">📊</span> 장르별 버즈
              </h2>
              <div className="space-y-3">
                {genreBuzzData.slice(0, 5).map((genre, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">
                        {genre.trend === 'up' ? '📈' : genre.trend === 'down' ? '📉' : '➡️'}
                      </span>
                      <span className="text-zinc-300 text-sm">{genre.genre}</span>
                    </div>
                    <div className={`text-sm font-medium ${
                      genre.acceleration > 30 ? 'text-emerald-400' :
                      genre.acceleration > 0 ? 'text-green-400' :
                      genre.acceleration < 0 ? 'text-red-400' : 'text-zinc-500'
                    }`}>
                      {genre.acceleration > 0 ? '+' : ''}{genre.acceleration}%
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-zinc-800">
                <div className="text-xs text-zinc-500 mb-2">🔥 떠오르는 장르</div>
                <div className="flex flex-wrap gap-1">
                  {genreBuzzData.filter(g => g.acceleration > 30).map((g, i) => (
                    <span key={i} className="text-xs px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400">
                      {g.genre}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 신규 발견 */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <span className="text-blue-400">✨</span> 신규 발견
              </h2>
              <div className="space-y-3">
                {gamesWithScores
                  .filter(g => g.firstDetected.includes('일'))
                  .slice(0, 3)
                  .map((game) => (
                  <div key={game.id} onClick={() => setSelectedGame(game)} className="p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 cursor-pointer transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{game.thumbnail}</span>
                      <span className="font-medium text-white text-sm">{game.name}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">{game.firstDetected} 첫 감지</span>
                      <span className={`font-medium ${getAccelerationColor(game.wishlistAcceleration)}`}>
                        가속도 +{game.wishlistAcceleration}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 데이터 내보내기 */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <span className="text-green-400">📥</span> 데이터 내보내기
              </h2>
              <div className="space-y-2">
                <button className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors flex items-center justify-center gap-2">
                  <span>📊</span> Excel 다운로드
                </button>
                <button className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors flex items-center justify-center gap-2">
                  <span>📄</span> CSV 다운로드
                </button>
                <button className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors flex items-center justify-center gap-2">
                  <span>🔗</span> API 연동
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Trending 탭
  const TrendingTab = () => (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-white">전체 게임 목록</h2>
        <div className="flex items-center gap-3 flex-wrap">
          <select 
            value={releaseFilter}
            onChange={(e) => setReleaseFilter(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">모든 상태</option>
            <option value="coming_soon">출시 예정</option>
            <option value="released">출시됨</option>
          </select>
          <select 
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">모든 장르</option>
            <option value="Horror">Horror</option>
            <option value="Metroidvania">Metroidvania</option>
            <option value="Souls-like">Souls-like</option>
            <option value="Colony Sim">Colony Sim</option>
            <option value="Cozy Sim">Cozy Sim</option>
            <option value="Action RPG">Action RPG</option>
          </select>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="signalScore">Signal Score 순</option>
            <option value="acceleration">가속도 순</option>
            <option value="wishlist">위시리스트 순</option>
            <option value="sentiment">감성 점수 순</option>
          </select>
        </div>
      </div>
      
      {/* 테이블 */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-zinc-800/50 text-xs text-zinc-500 font-medium">
            <div className="col-span-3">게임</div>
            <div className="col-span-1 text-center">Signal</div>
            <div className="col-span-2 text-center">가속도</div>
            <div className="col-span-2 text-center">위시리스트</div>
            <div className="col-span-1 text-center">감성</div>
            <div className="col-span-2 text-center">플랫폼 신호</div>
            <div className="col-span-1 text-center">상태</div>
          </div>
          
          <div className="divide-y divide-zinc-800/50">
            {filteredGames.map((game) => {
              const grade = getSignalGrade(game.signalScore);
              return (
                <div
                  key={game.id}
                  onClick={() => setSelectedGame(game)}
                  className="grid grid-cols-12 gap-4 px-5 py-4 hover:bg-zinc-800/30 cursor-pointer transition-colors items-center"
                >
                  <div className="col-span-3 flex items-center gap-3">
                    <span className="text-2xl">{game.thumbnail}</span>
                    <div>
                      <div className="font-medium text-white">{game.name}</div>
                      <div className="text-xs text-zinc-500">{game.studio} · {game.genre}</div>
                    </div>
                  </div>
                  <div className="col-span-1 text-center">
                    <span className={`text-xl font-bold ${
                      grade.color === 'red' ? 'text-red-400' :
                      grade.color === 'orange' ? 'text-orange-400' :
                      grade.color === 'yellow' ? 'text-yellow-400' : 'text-zinc-400'
                    }`}>
                      {game.signalScore}
                    </span>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className={`text-lg font-bold ${getAccelerationColor(game.wishlistAcceleration)}`}>
                      {game.wishlistAcceleration > 0 ? '+' : ''}{game.wishlistAcceleration}%
                    </div>
                    <div className="text-[10px] text-zinc-500">위시리스트 가속</div>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="text-zinc-300 font-medium">{formatNumber(game.wishlistCurrent)}</div>
                    <div className="text-[10px] text-emerald-400">+{game.wishlistVelocity}% /7d</div>
                  </div>
                  <div className="col-span-1 text-center">
                    <div className="text-zinc-300">{game.sentiment}%</div>
                    <div className={`text-[10px] ${game.sentimentChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {game.sentimentChange >= 0 ? '+' : ''}{game.sentimentChange}%
                    </div>
                  </div>
                  <div className="col-span-2 flex justify-center gap-2">
                    <div className="text-center">
                      <div className="text-xs text-zinc-400">{formatNumber(game.redditMentions7d)}</div>
                      <div className="text-[10px] text-zinc-600">Reddit</div>
                    </div>
                    <div className="text-center">
                      <div className="text-xs text-zinc-400">{formatNumber(game.twitchViewers)}</div>
                      <div className="text-[10px] text-zinc-600">Twitch</div>
                    </div>
                    {game.crossPlatformSignal && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 self-center">
                        동시↑
                      </span>
                    )}
                  </div>
                  <div className="col-span-1 text-center">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      game.releaseStatus === 'coming_soon' 
                        ? 'bg-blue-500/20 text-blue-400' 
                        : 'bg-zinc-700 text-zinc-400'
                    }`}>
                      {game.releaseStatus === 'coming_soon' ? '예정' : '출시'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  // 장르 분석 탭
  const GenreTab = () => (
    <div className="space-y-6">
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-6">장르별 버즈 트렌드</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {genreBuzzData.map((genre, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="w-28 text-sm text-zinc-400">{genre.genre}</div>
                <div className="flex-1 h-8 bg-zinc-800 rounded-lg overflow-hidden relative">
                  <div 
                    className={`h-full rounded-lg transition-all ${
                      genre.acceleration > 30 ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' :
                      genre.acceleration > 0 ? 'bg-gradient-to-r from-green-600 to-green-400' :
                      'bg-gradient-to-r from-zinc-600 to-zinc-500'
                    }`}
                    style={{ width: `${Math.min(genre.mentions7d / 200, 100)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-end pr-3">
                    <span className="text-xs text-white font-medium">
                      {formatNumber(genre.mentions7d)} 멘션
                    </span>
                  </div>
                </div>
                <div className={`w-16 text-right text-sm font-medium ${
                  genre.acceleration > 0 ? 'text-emerald-400' : 'text-red-400'
                }`}>
                  {genre.acceleration > 0 ? '+' : ''}{genre.acceleration}%
                </div>
              </div>
            ))}
          </div>
          
          <div className="bg-zinc-800/50 rounded-xl p-5">
            <h3 className="text-white font-medium mb-4">📌 이번 주 인사이트</h3>
            <div className="space-y-3 text-sm text-zinc-300">
              <p>• <span className="text-emerald-400 font-medium">Souls-like</span>와 <span className="text-emerald-400 font-medium">Cozy Sim</span> 장르가 동시에 급상승 중</p>
              <p>• <span className="text-red-400 font-medium">Action RPG</span> 장르는 포화 상태, 버즈 감소 추세</p>
              <p>• <span className="text-yellow-400 font-medium">Horror</span> 장르 내 신규 게임들이 주목받기 시작</p>
              <p>• 인디 게임 중심의 <span className="text-blue-400 font-medium">Colony Sim</span> 장르 꾸준한 성장</p>
            </div>
            
            <div className="mt-6 pt-4 border-t border-zinc-700">
              <h4 className="text-white font-medium mb-3">🎯 투자 관점 추천</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-zinc-300 text-sm">Souls-like + 신규 스튜디오 조합 주목</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-zinc-300 text-sm">Cozy Sim 장르 내 차별화된 게임 탐색</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // 게임 상세 모달
  const GameDetailModal = ({ game, onClose }) => {
    const grade = getSignalGrade(game.signalScore);
    
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 md:p-6" onClick={onClose}>
        <div className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          {/* 헤더 */}
          <div className="p-6 border-b border-zinc-800">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="text-5xl w-20 h-20 flex items-center justify-center bg-zinc-800 rounded-2xl">
                  {game.thumbnail}
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-1 flex-wrap">
                    <h2 className="text-2xl font-bold text-white">{game.name}</h2>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      grade.color === 'red' ? 'bg-red-500/20 text-red-400' :
                      grade.color === 'orange' ? 'bg-orange-500/20 text-orange-400' :
                      grade.color === 'yellow' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-zinc-700 text-zinc-400'
                    }`}>
                      {grade.emoji} {grade.grade} · {game.signalScore}점
                    </span>
                  </div>
                  <div className="text-zinc-400">{game.studio} · {game.genre}</div>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {game.signals.map((signal, i) => (
                      <span key={i} className="text-xs px-2 py-1 rounded-full bg-zinc-800 text-zinc-300">
                        {signal}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="text-zinc-500 hover:text-white text-2xl p-2">×</button>
            </div>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Signal Score 브레이크다운 */}
            <div className="bg-zinc-800/30 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">📊 Signal Score 분석</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className={`text-xl md:text-2xl font-bold ${getAccelerationColor(game.wishlistAcceleration)}`}>
                    +{game.wishlistAcceleration}%
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">위시리스트 가속</div>
                  <div className="text-[10px] text-zinc-600">가중치 30%</div>
                </div>
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className={`text-xl md:text-2xl font-bold ${getAccelerationColor(game.redditAcceleration)}`}>
                    +{game.redditAcceleration}%
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Reddit 가속</div>
                  <div className="text-[10px] text-zinc-600">가중치 20%</div>
                </div>
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className="text-xl md:text-2xl font-bold text-zinc-300">+{game.twitchGrowth}%</div>
                  <div className="text-xs text-zinc-500 mt-1">Twitch 성장</div>
                  <div className="text-[10px] text-zinc-600">가중치 15%</div>
                </div>
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className="text-xl md:text-2xl font-bold text-zinc-300">+{game.googleTrendsGrowth}%</div>
                  <div className="text-xs text-zinc-500 mt-1">Google 검색</div>
                  <div className="text-[10px] text-zinc-600">가중치 15%</div>
                </div>
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className="text-xl md:text-2xl font-bold text-emerald-400">{game.sentiment}%</div>
                  <div className="text-xs text-zinc-500 mt-1">감성 점수</div>
                  <div className="text-[10px] text-zinc-600">가중치 10%</div>
                </div>
                <div className="text-center p-3 bg-zinc-800/50 rounded-lg">
                  <div className="text-xl md:text-2xl font-bold text-purple-400">
                    {game.crossPlatformSignal ? '✓' : '-'}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">크로스플랫폼</div>
                  <div className="text-[10px] text-zinc-600">가중치 10%</div>
                </div>
              </div>
            </div>

            {/* 가속도 차트 */}
            <div className="bg-zinc-800/30 rounded-xl p-5">
              <h3 className="text-white font-medium mb-4">🚀 위시리스트 추이 (최근 14일)</h3>
              <div className="h-48 flex items-end gap-1">
                {game.dailyData.map((value, i) => {
                  const maxValue = Math.max(...game.dailyData);
                  const height = (value / maxValue) * 100;
                  const isRecent = i >= game.dailyData.length - 3;
                  return (
                    <div
                      key={i}
                      className={`flex-1 rounded-t transition-all ${
                        isRecent 
                          ? 'bg-gradient-to-t from-orange-600 to-red-400' 
                          : 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                      } opacity-80 hover:opacity-100`}
                      style={{ height: `${height}%` }}
                      title={`Day ${i + 1}: ${formatNumber(value)}`}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between text-xs text-zinc-600 mt-2">
                <span>14일 전</span>
                <span className="text-orange-400">← 가속 구간</span>
                <span>오늘</span>
              </div>
            </div>

            {/* 상세 정보 그리드 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-zinc-800/30 rounded-xl p-5">
                <h3 className="text-white font-medium mb-4">📱 플랫폼별 신호</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">Steam 위시리스트</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{formatNumber(game.wishlistCurrent)}</span>
                      <span className="text-emerald-400 text-sm ml-2">+{game.wishlistVelocity}%</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">Reddit 멘션 (7일)</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{game.redditMentions7d}</span>
                      <span className="text-emerald-400 text-sm ml-2">+{game.redditAcceleration}%</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">Twitch 시청자</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{formatNumber(game.twitchViewers)}</span>
                      <span className="text-emerald-400 text-sm ml-2">+{game.twitchGrowth}%</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-zinc-400">Google Trends</span>
                    <span className="text-emerald-400 font-medium">+{game.googleTrendsGrowth}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-800/30 rounded-xl p-5">
                <h3 className="text-white font-medium mb-4">🏢 스튜디오 정보</h3>
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">스튜디오</span>
                    <span className="text-white">{game.studio}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">출시 상태</span>
                    <span className={game.releaseStatus === 'coming_soon' ? 'text-blue-400' : 'text-zinc-300'}>
                      {game.releaseStatus === 'coming_soon' ? `출시 예정 (${game.releaseDate})` : '출시됨'}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">첫 감지일</span>
                    <span className="text-white">{game.firstDetected}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-zinc-400">Steam 페이지</span>
                    <a href="#" className="text-blue-400 hover:underline">바로가기 →</a>
                  </div>
                </div>
              </div>
            </div>

            {/* 액션 버튼 */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <button className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-medium py-3 rounded-xl transition-all">
                ✅ 컨택 리스트에 추가
              </button>
              <button className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-3 rounded-xl transition-colors">
                📋 주간 리포트에 포함
              </button>
              <button className="sm:w-auto px-6 bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-3 rounded-xl transition-colors">
                📥 내보내기
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* 헤더 */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 via-blue-500 to-purple-600 flex items-center justify-center text-xl">
                🎯
              </div>
              <div>
                <h1 className="text-xl font-bold">Game Signal</h1>
                <p className="text-xs text-zinc-500 hidden sm:block">Early Discovery Platform</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4">
              <div className="flex bg-zinc-800 rounded-lg p-1">
                {['24h', '7d', '30d'].map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-md transition-colors ${
                      timeRange === range
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
              
              <button className="relative p-2 text-zinc-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              </button>
            </div>
          </div>
          
          {/* 탭 네비게이션 */}
          <nav className="flex gap-4 md:gap-6 mt-4 overflow-x-auto pb-1">
            {[
              { id: 'overview', label: 'Overview', icon: '📊' },
              { id: 'trending', label: '전체 목록', icon: '📋' },
              { id: 'genre', label: '장르 분석', icon: '🎮' },
              { id: 'watchlist', label: 'Watchlist', icon: '👁️' },
              { id: 'reports', label: 'Reports', icon: '📑' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-emerald-500 text-white'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* 메인 컨텐츠 */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-6">
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'trending' && <TrendingTab />}
        {activeTab === 'genre' && <GenreTab />}
        {activeTab === 'watchlist' && (
          <div className="text-center py-20 text-zinc-500">
            Watchlist 탭 - 추후 구현 예정
          </div>
        )}
        {activeTab === 'reports' && (
          <div className="text-center py-20 text-zinc-500">
            Reports 탭 - 추후 구현 예정
          </div>
        )}
      </main>

      {/* 게임 상세 모달 */}
      {selectedGame && (
        <GameDetailModal game={selectedGame} onClose={() => setSelectedGame(null)} />
      )}
    </div>
  );
}
