import { NextRequest, NextResponse } from 'next/server';
import { generateOTP, storeOTP } from '../../../lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { phone } = await req.json();

    if (!phone || phone.length !== 10) {
      return NextResponse.json(
        { error: "Invalid phone number" },
        { status: 400 }
      );
    }

    // Generate 6-digit OTP
    const otp = generateOTP();

    // Store OTP with 5-minute expiration
    storeOTP(phone, otp);

    // In production, send OTP via SMS service
    console.log(`OTP for ${phone}: ${otp}`);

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