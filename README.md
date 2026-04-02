# 🎮 Game Signal

게임 트렌드 조기 발견 플랫폼

> 실시간 게임 트렌드를 한눈에 파악하는 데이터 대시보드

## 🎯 프로젝트 소개

Steam과 Reddit API를 활용하여 실시간 게임 트렌드를 수집·분석하는 자동화 대시보드

- **3개 외부 API 연동**: SteamSpy, Steam Store, Reddit
- **Signal Score 알고리즘**: 5가지 지표 기반 로그 스케일 정규화
- **실시간 데이터 수집**: 최근 2주간 Top 15 트렌딩 게임
- **데이터 시각화**: 필터링, 정렬, CSV/Excel 내보내기

## 🚀 빠른 시작

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev

# http://localhost:3000 접속
```

## 📊 주요 기능

### Overview 탭
- Signal Score 기반 게임 순위
- 통계 카드 (HOT/RISING/고품질/고몰입)
- 커뮤니티 화제 TOP 3
- 장르별 버즈 분석

### Trending 탭
- 전체 게임 목록 테이블
- 다중 필터 및 정렬
- CSV/Excel 다운로드

### 장르 분석 탭
- 실시간 장르별 인기도
- 장르 인사이트

## 🔧 기술 스택

- **Frontend**: Next.js 14, React, Tailwind CSS
- **Backend**: Next.js API Routes, Node.js
- **APIs**: SteamSpy, Steam Store, Reddit
- **Storage**: JSON

## 📖 상세 문서

자세한 내용은 [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md) 참조

## 🚀 Vercel 배포

```bash
# Vercel CLI 설치 (선택사항)
npm i -g vercel

# 배포
vercel
```

또는 [vercel.com](https://vercel.com)에서 GitHub repository import

---

**개발**: 2026.04  
**도구**: Cursor AI, Next.js 14
