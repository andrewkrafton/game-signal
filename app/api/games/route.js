import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// JSON 파일 경로
const DATA_FILE = path.join(process.cwd(), 'data', 'games.json');

// JSON 파일에서 데이터 읽기
function readGamesData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('데이터 읽기 실패:', error);
    return [];
  }
}

export async function GET(request) {
  try {
    const games = readGamesData();
    
    return NextResponse.json({
      success: true,
      data: games,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
