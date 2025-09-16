import { NextRequest, NextResponse } from 'next/server';
import { getStoredOTP, clearOTP, isOTPExpired } from '../../../lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { phone, otp } = await req.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { error: "Phone number and OTP are required" },
        { status: 400 }
      );
    }

    const storedData = getStoredOTP(phone);

    if (!storedData) {
      return NextResponse.json(
        { error: "OTP not found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (isOTPExpired(storedData)) {
      clearOTP(phone);
      return NextResponse.json(
        { error: "OTP has expired. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (storedData.otp !== otp) {
      return NextResponse.json(
        { error: "Invalid OTP" },
        { status: 400 }
      );
    }

    // Clear OTP after successful verification
    clearOTP(phone);

    return NextResponse.json({
      success: true,
      message: "Login successful",
      user: { phone }
    });

  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}