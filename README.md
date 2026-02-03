# Game Signal - Early Discovery Platform

게임/스튜디오 early signal을 발굴하는 대시보드 프로토타입입니다.

## 🚀 빠른 시작

### 1. 로컬에서 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run dev
```

브라우저에서 `http://localhost:3000` 접속

### 2. Vercel 배포

1. 이 프로젝트를 GitHub에 푸시
2. [Vercel](https://vercel.com)에서 "New Project" 클릭
3. GitHub 저장소 연결
4. "Deploy" 클릭

배포 완료 후 `https://your-project.vercel.app` URL로 접근 가능

## 📊 주요 기능

- **Signal Score**: 가중치 기반 종합 점수 (0-100)
- **가속도 감지**: 위시리스트/멘션 증가 속도의 변화 추적
- **장르별 버즈 분석**: 떠오르는 장르 트렌드
- **출시 상태 필터**: 출시 예정 게임 집중 탐색

## 🎯 Signal Score 가중치

| 지표 | 가중치 |
|------|--------|
| 위시리스트 가속도 | 30% |
| Reddit 멘션 가속 | 20% |
| Twitch 성장률 | 15% |
| Google Trends | 15% |
| 감성 점수 | 10% |
| 크로스플랫폼 동시상승 | 10% |

## 📁 프로젝트 구조

```
game-signal-app/
├── app/
│   ├── globals.css    # 전역 스타일
│   ├── layout.js      # 루트 레이아웃
│   └── page.js        # 메인 대시보드
├── package.json
├── tailwind.config.js
└── next.config.js
```

## 🔧 기술 스택

- **Framework**: Next.js 14
- **Styling**: Tailwind CSS
- **Deployment**: Vercel

## 📝 다음 단계

- [ ] 실제 Steam API 연동
- [ ] Reddit API 연동
- [ ] 데이터베이스 연결
- [ ] 자동 크롤링 스케줄러
- [ ] 주간 리포트 자동 생성
