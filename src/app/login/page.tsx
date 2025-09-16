"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  // Get stored user data
  const storedUser = typeof window !== 'undefined' ? localStorage.getItem('climateGuardUser') : null;
  const userData = storedUser ? JSON.parse(storedUser) : null;

  const handleSendOTP = () => {
    if (!phone || phone.length !== 10) {
      setMessage("Please enter a valid 10-digit phone number");
      return;
    }

    setStep("otp");
    setMessage("OTP sent successfully!");
  };

  const handleVerifyOTP = () => {
    if (!username.trim()) {
      setMessage("Please enter a username");
      return;
    }
    if (!otp || otp.length !== 6) {
      setMessage("Please enter a valid 6-digit OTP");
      return;
    }

    setLoading(true);

    // Store username and phone number for login
    const loginData = { name: username.trim(), phone };
    localStorage.setItem('climateGuardUser', JSON.stringify(loginData));

    // Accept any 6-digit OTP and redirect to main page
    setTimeout(() => {
      router.push("/");
    }, 1000);
  };

  return (
    <div className="font-sans min-h-screen bg-gradient-to-br from-sky-50 via-blue-100 to-cyan-100 relative overflow-hidden flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-20 left-10 w-72 h-72 bg-sky-200 rounded-full mix-blend-multiply filter blur-xl animate-pulse"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl animate-pulse animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-xl animate-pulse animation-delay-4000"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-r from-sky-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl">🔐</span>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-sky-600 to-blue-600 bg-clip-text text-transparent">
              Sign In
            </h1>
          </div>
          <p className="text-slate-600">Welcome back to ClimateGuard AI</p>
        </div>

        {/* Form */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-8">
          {step === "phone" ? (
            <div className="space-y-6">
              <div>
                <label className="block text-slate-700 font-medium mb-2">Phone Number</label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 text-sm text-slate-900 bg-slate-200 border border-r-0 border-slate-300 rounded-l-lg">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="flex-1 px-4 py-3 border border-slate-300 rounded-r-lg focus:outline-none focus:ring-2 focus:ring-sky-400"
                    placeholder="Enter 10-digit number"
                    maxLength={10}
                  />
                </div>
                {userData && (
                  <p className="text-sm text-sky-600 mt-2">
                    Welcome back, {userData.name}!
                  </p>
                )}
              </div>

              <button
                onClick={handleSendOTP}
                className="w-full py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                Send OTP
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <label className="block text-slate-700 font-medium mb-2">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400"
                  placeholder="Enter your username"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-2">Enter OTP</label>
                <p className="text-sm text-slate-600 mb-4">Enter any 6-digit OTP to continue</p>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-400 text-center text-2xl tracking-widest"
                  placeholder="000000"
                  maxLength={6}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep("phone")}
                  className="flex-1 py-3 bg-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-300 transition-all duration-300"
                >
                  Back
                </button>
                <button
                  onClick={handleVerifyOTP}
                  disabled={loading || !username.trim()}
                  className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50"
                >
                  {loading ? "Signing In..." : "Sign In"}
                </button>
              </div>
            </div>
          )}

          {message && (
            <div className={`mt-4 p-3 rounded-lg text-center ${
              message.includes("error") || message.includes("Invalid")
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}>
              {message}
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-slate-600">
              Don&apos;t have an account?{" "}
              <button
                onClick={() => router.push("/signup")}
                className="text-sky-600 font-semibold hover:text-sky-700 transition-colors"
              >
                Sign Up
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}