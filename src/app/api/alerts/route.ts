import { NextRequest, NextResponse } from 'next/server';

interface Alert {
  id: number;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  credibility: number;
  location: { lat: number; lng: number };
  timestamp: number;
  source: string;
}

const alerts: Alert[] = [
  {
    id: 1,
    message: "Heavy rainfall detected in Chennai area",
    severity: 'medium',
    credibility: 0.85,
    location: { lat: 13.0827, lng: 80.2707 },
    timestamp: Date.now() - 1800000,
    source: "Weather Station"
  },
  {
    id: 2,
    message: "Flood warning for coastal regions",
    severity: 'high',
    credibility: 0.92,
    location: { lat: 15.9129, lng: 79.7399 },
    timestamp: Date.now() - 3600000,
    source: "Meteorological Department"
  }
];

export async function GET() {
  return NextResponse.json(alerts);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  // Create new alert based on location data
  const newAlert: Alert = {
    id: Date.now(),
    message: `Alert for location: ${body.lat?.toFixed(4)}, ${body.lng?.toFixed(4)}`,
    severity: 'medium',
    credibility: 0.75,
    location: { lat: body.lat, lng: body.lng },
    timestamp: Date.now(),
    source: "Citizen Report"
  };

  alerts.push(newAlert);
  return NextResponse.json(newAlert);
}