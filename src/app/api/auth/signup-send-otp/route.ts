import { NextRequest, NextResponse } from 'next/server';
import { generateOTP, storeOTP, users } from '../../../lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { name, phone } = await req.json();

    if (!name || !phone || phone.length !== 10) {
      return NextResponse.json(
        { error: "Name and valid phone number are required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    if (users.has(phone)) {
      return NextResponse.json(
        { error: "User already exists. Please login instead." },
        { status: 400 }
      );
    }

    // Generate 6-digit OTP
    const otp = generateOTP();

    // Store OTP with 5-minute expiration
    storeOTP(phone, otp, name);

    // In production, send OTP via SMS service
    console.log(`Signup OTP for ${phone} (${name}): ${otp}`);

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully",
      // For development/demo purposes, include OTP in response
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    });

  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}