'use client';

import React, { useState, useEffect } from 'react';

// ============================================
// 신호 점수 계산 (실제 데이터만 사용)
// ============================================

const calculateSignalScore = (game, allGames = []) => {
  // 실제 수집된 데이터로 점수 계산 (정규화 개선)
  const weights = {
    redditBuzz: 0.35,           // Reddit 버즈
    steamReviews: 0.25,         // Steam 리뷰 수
    steamPlaytime: 0.20,        // 플레이타임
    reviewRatio: 0.15,          // 긍정 리뷰 비율
    engagement: 0.05            // 참여도 (리뷰/소유자 비율)
  };
  
  // 로그 스케일 정규화 (큰 숫자 차이를 더 잘 구분)
  const normalizeLog = (value, baseline = 1) => {
    if (value <= 0) return 0;
    return Math.min(Math.log10(value + 1) / Math.log10(baseline + 1) * 100, 100);
  };
  
  // 긍정 리뷰 비율 계산
  const totalReviews = (game.steamReviews || 0) + (game.steamReviewsNegative || 0);
  const reviewRatio = totalReviews > 0 ? ((game.steamReviews || 0) / totalReviews) * 100 : 0;
  
  // 소유자 수 파싱
  const parseOwners = (ownersStr) => {
    if (!ownersStr) return 0;
    const match = ownersStr.match(/[\d,]+/);
    if (!match) return 0;
    return parseInt(match[0].replace(/,/g, ''));
  };
  
  const owners = parseOwners(game.steamOwners);
  const engagement = owners > 0 ? ((game.steamReviews || 0) / owners) * 100000 : 0; // 리뷰 참여율
  
  const scores = {
    redditBuzz: normalizeLog(game.redditBuzzScore || 0, 50000),     // Reddit upvote 5만개 기준
    steamReviews: normalizeLog(game.steamReviews || 0, 100000),     // 리뷰 10만개 기준
    steamPlaytime: normalizeLog(game.steamPlaytime || 0, 5000),     // 5000시간 기준
    reviewRatio: reviewRatio,                                        // 이미 0-100
    engagement: Math.min(engagement * 20, 100)                      // 참여율 (0-100 스케일)
  };
  
  const finalScore = Object.keys(weights).reduce((total, key) => total + scores[key] * weights[key], 0);
  
  return Math.round(finalScore * 10) / 10; // 소수점 1자리
};

const getSignalGrade = (score) => {
  if (score >= 90) return { grade: 'HOT', color: 'red', emoji: '🔴', action: '즉시 검토 필요' };
  if (score >= 70) return { grade: 'RISING', color: 'orange', emoji: '🟠', action: '주간 리포트 포함' };
  if (score >= 60) return { grade: 'WATCH', color: 'yellow', emoji: '🟡', action: '관찰 리스트' };
  return { grade: 'NORMAL', color: 'gray', emoji: '⚪', action: '자동 모니터링' };
};

// ============================================
// 메인 컴포넌트
// ============================================

export default function Home() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedGame, setSelectedGame] = useState(null);
  const [releaseFilter, setReleaseFilter] = useState('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [sortBy, setSortBy] = useState('signalScore');
  const [categoryFilter, setCategoryFilter] = useState('all'); // 새로운 필터 추가
  
  // API에서 데이터 가져오기
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isCollecting, setIsCollecting] = useState(false);

  // CSV 다운로드 함수
  const downloadCSV = () => {
    const headers = ['순위', '게임명', 'Signal Score', 'Reddit 버즈', 'Steam 리뷰', '평균 플레이타임', '소유자', '장르'];
    const rows = filteredGames.map((game, idx) => [
      idx + 1,
      game.name,
      game.signalScore,
      game.redditBuzzScore || 0,
      game.steamReviews || 0,
      game.steamPlaytime || 0,
      game.steamOwners || 0,
      game.genre
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `game-signal-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Excel 다운로드 함수 (HTML 테이블 형식)
  const downloadExcel = () => {
    const headers = ['순위', '게임명', 'Signal Score', 'Reddit 버즈', 'Steam 리뷰', '평균 플레이타임', '소유자', '장르'];
    const rows = filteredGames.map((game, idx) => [
      idx + 1,
      game.name,
      game.signalScore,
      game.redditBuzzScore || 0,
      game.steamReviews || 0,
      game.steamPlaytime || 0,
      game.steamOwners || 0,
      game.genre
    ]);
    
    const htmlTable = `
      <table>
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    `;
    
    const blob = new Blob([htmlTable], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `game-signal-${new Date().toISOString().split('T')[0]}.xls`;
    link.click();
  };

  // 데이터 불러오기
  const fetchGames = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/games`);
      const result = await response.json();
      
      if (result.success) {
        setGames(result.data);
        setLastUpdated(new Date(result.lastUpdated));
      }
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  // 새 데이터 수집
  const collectNewData = async () => {
    try {
      setIsCollecting(true);
      const response = await fetch(`/api/collect`, { method: 'POST' });
      const result = await response.json();
      
      if (result.success) {
        setGames(result.data);
        setLastUpdated(new Date(result.timestamp));
        alert(`✅ ${result.data.length}개 게임 데이터 수집 완료!`);
      }
    } catch (error) {
      console.error('데이터 수집 실패:', error);
      alert('❌ 데이터 수집 실패');
    } finally {
      setIsCollecting(false);
    }
  };

  // 컴포넌트 마운트 시 데이터 로드
  useEffect(() => {
    fetchGames();
  }, []);

  // 자동 새로고침 (1시간마다)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchGames();
    }, 60 * 60 * 1000); // 1시간

    return () => clearInterval(interval);
  }, []);

  const gamesWithScores = games.map(game => ({
    ...game,
    signalScore: calculateSignalScore(game)
  }));

  // 실제 데이터로 장르별 집계 계산
  const genreBuzzData = React.useMemo(() => {
    const genreMap = {};
    
    gamesWithScores.forEach(game => {
      const genre = game.genre || 'Unknown';
      if (!genreMap[genre]) {
        genreMap[genre] = {
          genre,
          totalBuzz: 0,
          gameCount: 0
        };
      }
      genreMap[genre].totalBuzz += (game.redditBuzzScore || 0);
      genreMap[genre].gameCount += 1;
    });
    
    return Object.values(genreMap)
      .map(g => ({
        genre: g.genre,
        totalBuzz: g.totalBuzz,
        avgBuzz: Math.round(g.totalBuzz / g.gameCount),
        gameCount: g.gameCount
      }))
      .sort((a, b) => b.totalBuzz - a.totalBuzz);
  }, [gamesWithScores]);

  const filteredGames = gamesWithScores
    .filter(game => {
      if (releaseFilter === 'coming_soon' && game.releaseStatus !== 'coming_soon') return false;
      if (releaseFilter === 'released' && game.releaseStatus !== 'released') return false;
      if (genreFilter !== 'all' && game.genre !== genreFilter) return false;
      
      // 카테고리 필터 추가
      if (categoryFilter === 'hot' && game.signalScore < 90) return false;
      if (categoryFilter === 'rising' && (game.signalScore < 70 || game.signalScore >= 90)) return false;
      if (categoryFilter === 'quality') {
        const totalReviews = (game.steamReviews || 0) + (game.steamReviewsNegative || 0);
        const ratio = totalReviews > 100 ? (game.steamReviews || 0) / totalReviews : 0;
        if (ratio < 0.9 || totalReviews < 1000) return false;
      }
      if (categoryFilter === 'engagement' && (game.steamPlaytime || 0) < 1000) return false;
      
      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'signalScore': return b.signalScore - a.signalScore;
        case 'reddit': return (b.redditBuzzScore || 0) - (a.redditBuzzScore || 0);
        case 'reviews': return (b.steamReviews || 0) - (a.steamReviews || 0);
        case 'playtime': return (b.steamPlaytime || 0) - (a.steamPlaytime || 0);
        default: return b.signalScore - a.signalScore;
      }
    });

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getAccelerationColor = (value) => {
    if (value >= 80) return 'text-red-400';
    if (value >= 50) return 'text-orange-400';
    if (value >= 20) return 'text-yellow-400';
    if (value > 0) return 'text-green-400';
    return 'text-zinc-500';
  };

  const getAccelerationBg = (value) => {
    if (value >= 90) return 'bg-red-500/20 border-red-500/30';
    if (value >= 70) return 'bg-orange-500/20 border-orange-500/30';
    if (value >= 60) return 'bg-yellow-500/20 border-yellow-500/30';
    return 'bg-zinc-800/50 border-zinc-700/30';
  };

  // Overview 탭
  const OverviewTab = () => {
    const hotGames = gamesWithScores.filter(g => g.signalScore >= 90);
    const risingGames = gamesWithScores.filter(g => g.signalScore >= 70 && g.signalScore < 90);
    
    // 더 의미있는 지표들
    const highQualityGames = gamesWithScores.filter(g => {
      const totalReviews = (g.steamReviews || 0) + (g.steamReviewsNegative || 0);
      const ratio = totalReviews > 100 ? (g.steamReviews || 0) / totalReviews : 0;
      return ratio >= 0.9 && totalReviews >= 1000; // 90% 이상 긍정 + 리뷰 1000개 이상
    });
    
    const deepEngagementGames = gamesWithScores.filter(g => (g.steamPlaytime || 0) >= 1000); // 1000시간 이상
    
    const avgScore = gamesWithScores.length > 0 
      ? (gamesWithScores.reduce((sum, g) => sum + g.signalScore, 0) / gamesWithScores.length).toFixed(1)
      : 0;
    
    return (
      <div className="space-y-6">
        {/* 핵심 지표 카드 */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div 
            onClick={() => setCategoryFilter(categoryFilter === 'hot' ? 'all' : 'hot')}
            className={`bg-gradient-to-br from-red-900/30 to-red-950/30 border rounded-xl p-5 cursor-pointer transition-all hover:scale-105 ${
              categoryFilter === 'hot' ? 'border-red-500 ring-2 ring-red-500/50' : 'border-red-800/30'
            }`}
          >
            <div className="text-red-400 text-sm mb-1 flex items-center gap-1">
              🔴 HOT Signal
            </div>
            <div className="text-3xl font-bold text-white">{hotGames.length}</div>
            <div className="text-red-400/70 text-sm mt-1">즉시 검토 필요</div>
          </div>
          <div 
            onClick={() => setCategoryFilter(categoryFilter === 'rising' ? 'all' : 'rising')}
            className={`bg-gradient-to-br from-orange-900/30 to-orange-950/30 border rounded-xl p-5 cursor-pointer transition-all hover:scale-105 ${
              categoryFilter === 'rising' ? 'border-orange-500 ring-2 ring-orange-500/50' : 'border-orange-800/30'
            }`}
          >
            <div className="text-orange-400 text-sm mb-1 flex items-center gap-1">
              🟠 RISING
            </div>
            <div className="text-3xl font-bold text-white">{risingGames.length}</div>
            <div className="text-orange-400/70 text-sm mt-1">주목할 만함</div>
          </div>
          <div 
            onClick={() => setCategoryFilter(categoryFilter === 'quality' ? 'all' : 'quality')}
            className={`bg-gradient-to-br from-blue-900/30 to-blue-950/30 border rounded-xl p-5 cursor-pointer transition-all hover:scale-105 ${
              categoryFilter === 'quality' ? 'border-blue-500 ring-2 ring-blue-500/50' : 'border-blue-800/30'
            }`}
          >
            <div className="text-blue-400 text-sm mb-1 flex items-center gap-1">
              💎 고품질
            </div>
            <div className="text-3xl font-bold text-white">{highQualityGames.length}</div>
            <div className="text-blue-400/70 text-sm mt-1">긍정 90%+</div>
          </div>
          <div 
            onClick={() => setCategoryFilter(categoryFilter === 'engagement' ? 'all' : 'engagement')}
            className={`bg-gradient-to-br from-purple-900/30 to-purple-950/30 border rounded-xl p-5 cursor-pointer transition-all hover:scale-105 ${
              categoryFilter === 'engagement' ? 'border-purple-500 ring-2 ring-purple-500/50' : 'border-purple-800/30'
            }`}
          >
            <div className="text-purple-400 text-sm mb-1">🎮 고몰입</div>
            <div className="text-3xl font-bold text-white">{deepEngagementGames.length}</div>
            <div className="text-purple-400/70 text-sm mt-1">1000h+ 플레이</div>
          </div>
          <div 
            onClick={() => setCategoryFilter('all')}
            className={`bg-zinc-900/50 border rounded-xl p-5 cursor-pointer transition-all hover:scale-105 ${
              categoryFilter === 'all' ? 'border-zinc-500 ring-2 ring-zinc-500/50' : 'border-zinc-800'
            }`}
          >
            <div className="text-zinc-400 text-sm mb-1">📊 평균 점수</div>
            <div className="text-3xl font-bold text-white">{avgScore}</div>
            <div className="text-zinc-500 text-sm mt-1">{gamesWithScores.length}개 게임</div>
          </div>
        </div>

        {/* 메인 그리드 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Signal Score 기반 게임 리스트 */}
          <div className="lg:col-span-2 bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <span>🎯</span> Signal Score 순위
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-zinc-500">
                    {categoryFilter === 'all' 
                      ? 'Signal Score 높은 순 상위 7개 (전체는 Trending 탭에서)'
                      : 'Signal Score 높은 순으로 전체 표시'
                    }
                  </p>
                  {categoryFilter !== 'all' && (
                    <button
                      onClick={() => setCategoryFilter('all')}
                      className="text-xs px-2 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-md transition-colors"
                    >
                      {categoryFilter === 'hot' && '🔴 HOT만 표시 중'}
                      {categoryFilter === 'rising' && '🟠 RISING만 표시 중'}
                      {categoryFilter === 'quality' && '💎 고품질만 표시 중'}
                      {categoryFilter === 'engagement' && '🎮 고몰입만 표시 중'}
                      <span className="ml-1">✕</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> HOT</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> RISING</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> WATCH</span>
              </div>
            </div>
            
            <div className="space-y-3">
              {filteredGames.length === 0 ? (
                <div className="text-center py-12 text-zinc-500">
                  <div className="text-4xl mb-3">🔍</div>
                  <div className="text-sm">해당 조건의 게임이 없습니다</div>
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className="mt-4 px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-sm transition-colors"
                  >
                    전체 보기
                  </button>
                </div>
              ) : (
                // categoryFilter가 'all'이면 7개만, 특정 필터 선택 시 전체 보기
                (categoryFilter === 'all' ? filteredGames.slice(0, 7) : filteredGames).map((game, index) => {
                const grade = getSignalGrade(game.signalScore);
                return (
                  <div
                    key={game.id}
                    onClick={() => setSelectedGame(game)}
                    className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border ${getAccelerationBg(game.signalScore)} hover:scale-[1.01]`}
                  >
                    <div className="text-2xl font-bold text-zinc-600 w-8">
                      {index + 1}
                    </div>
                    <img 
                      src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appId}/capsule_231x87.jpg`}
                      alt={game.name}
                      className="w-16 h-16 object-cover rounded-lg bg-zinc-800/50"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="hidden text-2xl w-16 h-16 items-center justify-center bg-zinc-800/50 rounded-lg">
                      {game.thumbnail}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-semibold text-white">{game.name}</span>
                        {game.trendRank && game.trendRank <= 10 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">
                            Top {game.trendRank}
                          </span>
                        )}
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
                      <div className={`text-xl font-bold ${getAccelerationColor(game.redditBuzzScore || 0)}`}>
                        {formatNumber(game.redditBuzzScore || 0)}
                      </div>
                      <div className="text-[10px] text-zinc-500">Reddit 버즈</div>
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
              })
              )}
            </div>
          </div>

          {/* 사이드바 */}
          <div className="space-y-6">
            {/* 장르별 버즈 */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <span className="text-purple-400">📊</span> 장르별 버즈
              </h2>
              <div className="text-xs text-zinc-500 mb-3">Reddit 버즈 합산 기준</div>
              <div className="space-y-3">
                {genreBuzzData.slice(0, 5).map((genre, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-600">#{index + 1}</span>
                      <span className="text-zinc-300 text-sm">{genre.genre}</span>
                      <span className="text-xs text-zinc-600">({genre.gameCount}개)</span>
                    </div>
                    <div className="text-sm font-medium text-purple-400">
                      {genre.totalBuzz.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-zinc-800">
                <div className="text-xs text-zinc-500 mb-2">🔥 가장 핫한 장르</div>
                <div className="flex flex-wrap gap-1">
                  {genreBuzzData.slice(0, 3).map((g, i) => (
                    <span key={i} className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-400">
                      {g.genre}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 커뮤니티 화제 */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                <span className="text-red-400">🔥</span> 커뮤니티 화제
              </h2>
              <div className="text-xs text-zinc-500 mb-3">Reddit upvote 상위 3개</div>
              <div className="space-y-3">
                {gamesWithScores
                  .sort((a, b) => (b.redditBuzzScore || 0) - (a.redditBuzzScore || 0))
                  .slice(0, 3)
                  .map((game, idx) => (
                  <div key={game.id} onClick={() => setSelectedGame(game)} className="p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 cursor-pointer transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-zinc-600">#{idx + 1}</span>
                      <img 
                        src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appId}/capsule_231x87.jpg`}
                        alt={game.name}
                        className="w-12 h-12 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'inline';
                        }}
                      />
                      <span className="hidden text-lg">{game.thumbnail}</span>
                      <span className="font-medium text-white text-sm flex-1 truncate">{game.name}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Reddit 버즈</span>
                      <span className="font-bold text-red-400">
                        {(game.redditBuzzScore || 0).toLocaleString()} upvotes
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
                <button 
                  onClick={downloadExcel}
                  className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors flex items-center justify-center gap-2"
                >
                  <span>📊</span> Excel 다운로드
                </button>
                <button 
                  onClick={downloadCSV}
                  className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-300 transition-colors flex items-center justify-center gap-2"
                >
                  <span>📄</span> CSV 다운로드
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
            <option value="Action">Action</option>
            <option value="Adventure">Adventure</option>
            <option value="RPG">RPG</option>
            <option value="Strategy">Strategy</option>
            <option value="FPS">FPS</option>
            <option value="Simulation">Simulation</option>
            <option value="Survival">Survival</option>
            <option value="Sandbox">Sandbox</option>
            <option value="Horror">Horror</option>
            <option value="Roguelike">Roguelike</option>
            <option value="Multiplayer">Multiplayer</option>
            <option value="Racing">Racing</option>
            <option value="Sports">Sports</option>
            <option value="Puzzle">Puzzle</option>
            <option value="Indie">Indie</option>
            <option value="Casual">Casual</option>
          </select>
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="signalScore">Signal Score 순</option>
            <option value="reddit">Reddit 버즈 순</option>
            <option value="reviews">리뷰 수 순</option>
            <option value="playtime">플레이타임 순</option>
          </select>
        </div>
      </div>
      
      {/* 테이블 */}
      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 bg-zinc-800/50 text-xs text-zinc-500 font-medium">
            <div className="col-span-3">게임</div>
            <div className="col-span-1 text-center">Signal</div>
            <div className="col-span-2 text-center">Reddit 버즈</div>
            <div className="col-span-2 text-center">Steam 리뷰</div>
            <div className="col-span-2 text-center">플레이타임</div>
            <div className="col-span-1 text-center">소유자</div>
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
                    <img 
                      src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appId}/capsule_231x87.jpg`}
                      alt={game.name}
                      className="w-16 h-10 object-cover rounded"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'inline';
                      }}
                    />
                    <span className="hidden text-2xl">{game.thumbnail}</span>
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
                    <div className={`text-lg font-bold ${getAccelerationColor(game.redditBuzzScore || 0)}`}>
                      {game.redditBuzzScore || 0}
                    </div>
                    <div className="text-[10px] text-zinc-500">7일 멘션 수</div>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="text-zinc-300 font-medium">{formatNumber(game.steamReviews || 0)}</div>
                    <div className="text-[10px] text-emerald-400">긍정 리뷰</div>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="text-zinc-300">{game.steamPlaytime || 0}분</div>
                    <div className="text-[10px] text-zinc-500">평균 플레이</div>
                  </div>
                  <div className="col-span-1 text-center">
                    <div className="text-xs text-zinc-400">{game.steamOwners || '-'}</div>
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
        <h2 className="text-lg font-semibold text-white mb-6">장르별 버즈 트렌드 (실제 데이터)</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            {genreBuzzData.map((genre, index) => (
              <div key={index} className="flex items-center gap-4">
                <div className="w-28 text-sm text-zinc-400">{genre.genre}</div>
                <div className="flex-1 h-8 bg-zinc-800 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full rounded-lg transition-all bg-gradient-to-r from-purple-600 to-purple-400"
                    style={{ width: `${Math.min((genre.totalBuzz / (genreBuzzData[0]?.totalBuzz || 1)) * 100, 100)}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-end pr-3">
                    <span className="text-xs text-white font-medium">
                      {genre.totalBuzz.toLocaleString()} upvotes
                    </span>
                  </div>
                </div>
                <div className="w-16 text-right text-xs text-zinc-500">
                  {genre.gameCount}개
                </div>
              </div>
            ))}
          </div>
          
          <div className="bg-zinc-800/50 rounded-xl p-5">
            <h3 className="text-white font-medium mb-4">📌 장르 분석</h3>
            <div className="space-y-3 text-sm text-zinc-300">
              <div className="p-3 bg-zinc-900/50 rounded-lg">
                <div className="text-purple-400 font-medium mb-1">🏆 최고 인기 장르</div>
                <div className="text-white">{genreBuzzData[0]?.genre || 'N/A'}</div>
                <div className="text-xs text-zinc-500 mt-1">
                  총 {genreBuzzData[0]?.totalBuzz.toLocaleString() || 0} upvotes
                </div>
              </div>
              
              <div className="p-3 bg-zinc-900/50 rounded-lg">
                <div className="text-blue-400 font-medium mb-1">🎮 게임 수 최다</div>
                <div className="text-white">
                  {[...genreBuzzData].sort((a, b) => b.gameCount - a.gameCount)[0]?.genre || 'N/A'}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  {[...genreBuzzData].sort((a, b) => b.gameCount - a.gameCount)[0]?.gameCount || 0}개 게임 추적 중
                </div>
              </div>
              
              <div className="p-3 bg-zinc-900/50 rounded-lg">
                <div className="text-emerald-400 font-medium mb-1">⚡ 평균 버즈 최고</div>
                <div className="text-white">
                  {[...genreBuzzData].sort((a, b) => b.avgBuzz - a.avgBuzz)[0]?.genre || 'N/A'}
                </div>
                <div className="text-xs text-zinc-500 mt-1">
                  게임당 평균 {[...genreBuzzData].sort((a, b) => b.avgBuzz - a.avgBuzz)[0]?.avgBuzz.toLocaleString() || 0} upvotes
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
                <img 
                  src={`https://cdn.cloudflare.steamstatic.com/steam/apps/${game.appId}/header.jpg`}
                  alt={game.name}
                  className="w-20 h-20 object-cover rounded-2xl bg-zinc-800"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                <div className="hidden text-5xl w-20 h-20 items-center justify-center bg-zinc-800 rounded-2xl">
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
              <h3 className="text-white font-medium mb-4">📊 Signal Score 분석 (실제 데이터)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-zinc-800/50 rounded-lg">
                  <div className={`text-2xl md:text-3xl font-bold ${getAccelerationColor(game.redditBuzzScore || 0)}`}>
                    {game.redditBuzzScore || 0}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Reddit 버즈</div>
                  <div className="text-[10px] text-zinc-600">가중치 40%</div>
                </div>
                <div className="text-center p-4 bg-zinc-800/50 rounded-lg">
                  <div className="text-2xl md:text-3xl font-bold text-emerald-400">
                    {formatNumber(game.steamReviews || 0)}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Steam 리뷰 수</div>
                  <div className="text-[10px] text-zinc-600">가중치 35%</div>
                </div>
                <div className="text-center p-4 bg-zinc-800/50 rounded-lg">
                  <div className="text-2xl md:text-3xl font-bold text-blue-400">
                    {game.steamPlaytime || 0}분
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">평균 플레이타임</div>
                  <div className="text-[10px] text-zinc-600">가중치 25%</div>
                </div>
              </div>
            </div>

            {/* 상세 정보 그리드 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-zinc-800/30 rounded-xl p-5">
                <h3 className="text-white font-medium mb-4">📊 Steam 데이터 (실제)</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">소유자 수</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{game.steamOwners || '-'}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">긍정 리뷰</span>
                    <div className="text-right">
                      <span className="text-emerald-400 font-medium">{formatNumber(game.steamReviews || 0)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">부정 리뷰</span>
                    <div className="text-right">
                      <span className="text-red-400 font-medium">{formatNumber(game.steamReviewsNegative || 0)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-zinc-400">평균 플레이타임</span>
                    <span className="text-white font-medium">{game.steamPlaytime || 0}분</span>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-800/30 rounded-xl p-5">
                <h3 className="text-white font-medium mb-4">💬 Reddit 데이터 (실제)</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">7일 멘션</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{game.redditMentions7d || 0}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">30일 멘션</span>
                    <div className="text-right">
                      <span className="text-white font-medium">{game.redditMentions30d || 0}</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-zinc-700/50">
                    <span className="text-zinc-400">버즈 점수</span>
                    <div className="text-right">
                      <span className={`font-medium ${getAccelerationColor(game.redditBuzzScore || 0)}`}>
                        {game.redditBuzzScore || 0}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-zinc-400">첫 감지일</span>
                    <span className="text-white">{game.firstDetected}</span>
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
              {lastUpdated && (
                <div className="text-xs text-zinc-500">
                  마지막 업데이트: {lastUpdated.toLocaleTimeString('ko-KR')}
                </div>
              )}
              
              <div className="px-3 py-1.5 bg-zinc-800/50 border border-zinc-700 rounded-lg text-xs text-zinc-400">
                최근 2주간 데이터
              </div>
              
              <button 
                onClick={collectNewData}
                disabled={isCollecting}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                  isCollecting 
                    ? 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isCollecting ? '수집 중...' : '🔄 데이터 수집'}
              </button>
              
              <button 
                onClick={fetchGames}
                className="p-2 text-zinc-400 hover:text-white transition-colors"
                title="새로고침"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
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
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin text-5xl mb-4">⚙️</div>
              <div className="text-zinc-400">데이터 로딩 중...</div>
            </div>
          </div>
        ) : games.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📭</div>
            <div className="text-zinc-400 mb-4">아직 수집된 데이터가 없습니다</div>
            <button 
              onClick={collectNewData}
              disabled={isCollecting}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-medium transition-colors"
            >
              {isCollecting ? '수집 중...' : '🔄 첫 데이터 수집 시작'}
            </button>
          </div>
        ) : (
          <>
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
          </>
        )}
      </main>

      {/* 게임 상세 모달 */}
      {selectedGame && (
        <GameDetailModal game={selectedGame} onClose={() => setSelectedGame(null)} />
      )}
    </div>
  );
}
