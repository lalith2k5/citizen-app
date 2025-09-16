import { NextRequest, NextResponse } from 'next/server';

interface Report {
  hazard: string;
  location: { lat: number; lng: number };
  mediaName?: string;
  mediaDataUrl?: string;
  timestamp: number;
  id?: number;
}

const reports: Report[] = [];

export async function POST(req: NextRequest) {
  const data: Report = await req.json();
  reports.push({ ...data, id: Date.now() });
  return NextResponse.json({ success: true });
}

export async function GET() {
  return NextResponse.json(reports);
}
