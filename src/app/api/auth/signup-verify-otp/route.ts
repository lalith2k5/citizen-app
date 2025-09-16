import { NextRequest, NextResponse } from 'next/server';
import { getStoredOTP, clearOTP, isOTPExpired, users } from '../../../lib/otpStore';

export async function POST(req: NextRequest) {
  try {
    const { name, phone, otp } = await req.json();

    if (!name || !phone || !otp) {
      return NextResponse.json(
        { error: "Name, phone number and OTP are required" },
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

    if (storedData.otp !== otp || storedData.name !== name) {
      return NextResponse.json(
        { error: "Invalid OTP or name mismatch" },
        { status: 400 }
      );
    }

    // Create user account
    users.set(phone, { name, phone });

    // Clear OTP after successful verification
    clearOTP(phone);

    return NextResponse.json({
      success: true,
      message: "Account created successfully",
      user: { name, phone }
    });

  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}