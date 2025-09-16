// Shared OTP storage for all authentication routes
// In production, use Redis or database

// Use global object to persist across hot reloads
declare global {
  var otpStore: Map<string, { otp: string; expires: number; name?: string }>;
  var users: Map<string, { name: string; phone: string }>;
}

if (!global.otpStore) {
  global.otpStore = new Map<string, { otp: string; expires: number; name?: string }>();
}

if (!global.users) {
  global.users = new Map<string, { name: string; phone: string }>();
}

export const otpStore = global.otpStore;
export const users = global.users;

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function storeOTP(phone: string, otp: string, name?: string) {
  const data = {
    otp,
    expires: Date.now() + 5 * 60 * 1000, // 5 minutes
    name
  };
  otpStore.set(phone, data);
}

export function getStoredOTP(phone: string) {
  return otpStore.get(phone);
}

export function clearOTP(phone: string) {
  otpStore.delete(phone);
}

export function isOTPExpired(storedData: { otp: string; expires: number; name?: string }) {
  return Date.now() > storedData.expires;
}