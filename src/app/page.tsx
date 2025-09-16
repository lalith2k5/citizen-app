

"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { saveReportOffline, getOfflineReports, clearOfflineReports, HazardReport } from "./offlineReports";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";


type Alert = { id: number; message: string };

type HazardType = "flood" | "cyclone";

// Generate Smart Recommendations based on location and alerts
function generateSmartRecommendations(location: { lat: number; lng: number } | null, alerts: Alert[]) {
  const recommendations: string[] = [];

  if (!location || !Array.isArray(alerts) || alerts.length === 0) return recommendations;

  // Analyze alerts for location-based recommendations
  alerts.forEach((alert: Alert) => {
    const alertMessage = alert.message.toLowerCase();

    // Flood-related recommendations
    if (alertMessage.includes('flood') || alertMessage.includes('water')) {
      recommendations.push("🏠 Move to higher ground immediately");
      recommendations.push("🚗 Avoid driving through flooded areas");
      recommendations.push("📦 Move valuable items to upper floors");
      recommendations.push("🏥 Locate nearest emergency shelter");
    }

    // Cyclone/storm recommendations
    if (alertMessage.includes('cyclone') || alertMessage.includes('storm') || alertMessage.includes('wind')) {
      recommendations.push("🪟 Secure windows and doors");
      recommendations.push("🔌 Unplug electrical appliances");
      recommendations.push("🏠 Stay indoors away from windows");
      recommendations.push("📱 Keep emergency kit ready");
    }

    // General emergency recommendations
    if (alertMessage.includes('emergency') || alertMessage.includes('disaster')) {
      recommendations.push("📞 Keep phone charged and emergency numbers ready");
      recommendations.push("👨‍👩‍👧‍👦 Stay with family and avoid separation");
      recommendations.push("💧 Stock up on water and non-perishable food");
      recommendations.push("🆘 Know your evacuation routes");
    }
  });

  // Location-based general recommendations
  if (location) {
    recommendations.push("📍 Stay updated with local authorities");
    recommendations.push("🚨 Report any hazards you observe");
    recommendations.push("🤝 Help neighbors in need");
  }

  return [...new Set(recommendations)]; // Remove duplicates
}

export default function Home() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [showProfile, setShowProfile] = useState(false);

  // Get stored user data
  const storedUser = typeof window !== 'undefined' ? localStorage.getItem('climateGuardUser') : null;
  const userData = storedUser ? JSON.parse(storedUser) : null;

  // Check authentication on component mount
  useEffect(() => {
    if (!storedUser) {
      router.push('/login');
    }
  }, [router, storedUser]);

  // All hooks must be called in the same order every time
  const [hazard, setHazard] = useState<HazardType | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [media, setMedia] = useState<File | null>(null);
  const [offline, setOffline] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [manualLocation, setManualLocation] = useState<{ lat: string; lng: string }>({ lat: "", lng: "" });
  const [showManualMap, setShowManualMap] = useState(false);
  const [showUnauthorizedPopup, setShowUnauthorizedPopup] = useState(false);
  const [locationStatus, setLocationStatus] = useState<'detecting' | 'success' | 'failed' | 'denied'>('detecting');
  const [isDetectingLocation, setIsDetectingLocation] = useState(true);
  const [showSOSModal, setShowSOSModal] = useState(false);
  const [sosDescription, setSosDescription] = useState("");
  const [sosMedia, setSosMedia] = useState<File | null>(null);
  const [sosSending, setSosSending] = useState(false);
  const [smartRecommendations, setSmartRecommendations] = useState<string[]>([]);
  const [showTutorials, setShowTutorials] = useState(false);
  const [currentTutorial, setCurrentTutorial] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  const MapPicker = dynamic(() => import("./MapPicker"), { ssr: false });
  // Request notification permission on mount
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      Notification.requestPermission();
    }
  }, []);

  // Fetch alerts from backend API for current location
  useEffect(() => {
    if (!location) return;
    fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(location),
    })
      .then(res => res.json())
      .then((data: Alert[]) => {
        setAlerts(data);
        if (data.length > 0 && "Notification" in window && Notification.permission === "granted") {
          data.forEach(a => new Notification(a.message));
        }
      });
  }, [location]);

  // Update smart recommendations when alerts or location change
  useEffect(() => {
    const recommendations = generateSmartRecommendations(location, alerts);
    setSmartRecommendations(recommendations);
  }, [alerts, location]);

  // Enhanced location detection with better user feedback
  useEffect(() => {
    const detectLocation = async () => {
      setIsDetectingLocation(true);
      setLocationStatus('detecting');

      if (!navigator.geolocation) {
        setLocationStatus('failed');
        setStatus("Geolocation is not supported by this browser");
        setIsDetectingLocation(false);
        return;
      }

      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000, // 10 second timeout
            maximumAge: 300000 // Accept cached position up to 5 minutes old
          });
        });

        const { latitude, longitude } = position.coords;

        // Check if location is within India
        if (isLocationInIndia(latitude, longitude)) {
          setLocation({ lat: latitude, lng: longitude });
          setLocationStatus('success');
          setStatus("Location detected successfully");
        } else {
          setLocationStatus('failed');
          setStatus("Location detected but outside India. Please set manually.");
        }
      } catch (error) {
        console.log('Location detection error:', error);

        const geoError = error as GeolocationPositionError;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setLocationStatus('denied');
          setStatus("Location permission denied. Please allow location access or set manually.");
        } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
          setLocationStatus('failed');
          setStatus("Location unavailable. Please check GPS and try again or set manually.");
        } else if (geoError.code === geoError.TIMEOUT) {
          setLocationStatus('failed');
          setStatus("Location detection timed out. Please try again or set manually.");
        } else {
          setLocationStatus('failed');
          setStatus("Unable to detect location. Please set manually.");
        }
      }

      setIsDetectingLocation(false);
    };

    detectLocation();

    // Handle online/offline status
    setOffline(!navigator.onLine);
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Check if location is within India
  function isLocationInIndia(lat: number, lng: number): boolean {
    // India's approximate boundaries
    const indiaBounds = {
      north: 37.6,   // Northernmost point
      south: 8.4,    // Southernmost point
      east: 97.25,   // Easternmost point
      west: 68.7     // Westernmost point
    };

    return lat >= indiaBounds.south &&
           lat <= indiaBounds.north &&
           lng >= indiaBounds.west &&
           lng <= indiaBounds.east;
  }

  // Retry auto-detection
  const retryAutoDetection = () => {
    setIsDetectingLocation(true);
    setLocationStatus('detecting');
    setStatus("");

    if (!navigator.geolocation) {
      setLocationStatus('failed');
      setStatus("Geolocation is not supported by this browser");
      setIsDetectingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (isLocationInIndia(latitude, longitude)) {
          setLocation({ lat: latitude, lng: longitude });
          setLocationStatus('success');
          setStatus("Location detected successfully");
        } else {
          setLocationStatus('failed');
          setStatus("Location detected but outside India. Please set manually.");
        }
        setIsDetectingLocation(false);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocationStatus('denied');
          setStatus("Location permission denied. Please allow location access or set manually.");
        } else {
          setLocationStatus('failed');
          setStatus("Unable to detect location. Please set manually.");
        }
        setIsDetectingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  // If location permission denied, allow map selection
  function handleMapPick(lat: number, lng: number) {
    if (isLocationInIndia(lat, lng)) {
      setLocation({ lat, lng });
      setLocationStatus('success');
      setStatus("Location set successfully");
      setShowManualMap(false); // Hide the map after selection
    } else {
      setShowUnauthorizedPopup(true);
    }
  }

  // Handle media file input
  function handleMedia(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      setMedia(e.target.files[0]);
    }
  }

  // Handle SOS media file input
  function handleSOSMedia(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      setSosMedia(e.target.files[0]);
    }
  }

  // Send Emergency SOS
  async function sendSOS() {
    if (!location) {
      alert("Location not available. Please enable location services.");
      return;
    }

    setSosSending(true);

    try {
      let mediaDataUrl: string | undefined = undefined;
      if (sosMedia) {
        mediaDataUrl = await fileToDataUrl(sosMedia);
      }

      const sosData = {
        user: userData?.name || "Unknown User",
        phone: userData?.phone || "Unknown",
        location,
        description: sosDescription || "Emergency SOS - Immediate assistance required!",
        mediaName: sosMedia?.name,
        mediaDataUrl,
        timestamp: Date.now(),
        emergency: true
      };

      // Send to emergency API endpoint
      const response = await fetch("/api/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sosData),
      });

      if (response.ok) {
        alert("🚨 EMERGENCY SOS SENT! Help is on the way. Stay safe!");
        setShowSOSModal(false);
        setSosDescription("");
        setSosMedia(null);

        // Trigger device vibration if available
        if (navigator.vibrate) {
          navigator.vibrate([200, 100, 200, 100, 200]);
        }
      } else {
        alert("Failed to send SOS. Please try again or call emergency services directly.");
      }
    } catch (error) {
      console.error("SOS Error:", error);
      alert("Failed to send SOS. Please call emergency services directly: 112");
    } finally {
      setSosSending(false);
    }
  }


  // Emergency Tutorials Data
  const tutorials = [
    {
      title: "Flood Preparedness",
      icon: "🌊",
      content: [
        "🏠 Move valuables to higher floors",
        "🚗 Park vehicles on higher ground",
        "📦 Prepare emergency kit with water, food, medicines",
        "🔋 Keep power banks and flashlights ready",
        "📞 Save emergency contact numbers",
        "🗺️ Know evacuation routes in your area"
      ]
    },
    {
      title: "Cyclone Safety",
      icon: "🌀",
      content: [
        "🪟 Secure windows with plywood or storm shutters",
        "🏠 Stay indoors during the storm",
        "🔌 Unplug all electrical appliances",
        "💧 Store drinking water (1 liter per person per day)",
        "📻 Keep battery-powered radio for updates",
        "🚪 Stay away from windows and glass doors"
      ]
    },
    {
      title: "Emergency Kit Essentials",
      icon: "🎒",
      content: [
        "💊 Prescription medicines (1 week supply)",
        "🥫 Non-perishable food (3 days minimum)",
        "💧 Drinking water (1 gallon per person per day)",
        "🔋 Extra batteries and power banks",
        "🩹 First aid kit with bandages and antiseptics",
        "📋 Important documents in waterproof container"
      ]
    },
    {
      title: "During Emergency",
      icon: "🚨",
      content: [
        "📱 Keep phone charged and with you at all times",
        "👨‍👩‍👧‍👦 Stay with family, don't get separated",
        "🏥 Know location of nearest hospital/shelter",
        "🚫 Don't spread rumors, follow official updates",
        "🤝 Help neighbors, especially elderly and children",
        "📢 Listen to authorities and follow instructions"
      ]
    }
  ];

  // Tutorial Navigation
  const nextTutorial = () => {
    setCurrentTutorial((prev) => (prev + 1) % tutorials.length);
  };

  const prevTutorial = () => {
    setCurrentTutorial((prev) => (prev - 1 + tutorials.length) % tutorials.length);
  };

  // Voice-to-Text Functions
  const startVoiceRecording = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    // Type assertion for Speech Recognition API
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = i18n.language || 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setVoiceText(transcript);
      setStatus(`Voice recorded: "${transcript}"`);
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setStatus('Voice recognition failed. Please try again.');
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognition.start();
  };

  const stopVoiceRecording = () => {
    setIsRecording(false);
    // The recognition will automatically stop when onend is called
  };


  // Convert media file to base64 for offline storage
  function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Submit report, store offline if needed
  async function submitReport() {
    if (!hazard) return setStatus(t("selectHazard"));
    if (!location) return setStatus(t("locationUnavailable"));
    let mediaDataUrl: string | undefined = undefined;
    if (media) {
      mediaDataUrl = await fileToDataUrl(media);
    }

    // Combine voice text with any additional description
    const description = voiceText ? `Voice Report: ${voiceText}` : '';

    const report: HazardReport = {
      hazard,
      location,
      mediaName: media?.name,
      mediaDataUrl,
      timestamp: Date.now(),
      description, // Add voice transcript to report
    };
    if (offline) {
      await saveReportOffline(report);
      setStatus(t("savedOffline"));
    } else {
      // Send to backend API
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
      });
      setStatus(t("reportSubmitted"));
    }
    // Don't reset hazard/media here; let user see success message and choose to submit again
  }

  // Sync offline reports when back online
  useEffect(() => {
    async function syncReports() {
      if (!offline) {
        const reports = await getOfflineReports();
        if (reports.length > 0) {
          // Send each report to backend API
          for (const r of reports) {
            await fetch("/api/reports", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(r),
            });
          }
          await clearOfflineReports();
          setStatus(t("offlineSynced"));
        }
      }
    }
    syncReports();
    // Only run when offline status changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline]);

  // Temporarily disabled authentication for debugging
return (
  <div className="font-sans min-h-screen bg-blue-50 relative overflow-hidden">
    {/* Static background elements */}
    <div className="absolute inset-0 opacity-30">
      <div className="absolute top-20 left-10 w-80 h-80 bg-blue-100 rounded-full"></div>
      <div className="absolute top-40 right-10 w-96 h-96 bg-sky-100 rounded-full"></div>
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-cyan-100 rounded-full"></div>
      <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-blue-50 rounded-full"></div>
      <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-sky-50 rounded-full"></div>
      <div className="absolute top-10 right-1/3 w-48 h-48 bg-cyan-50 rounded-full"></div>
      <div className="absolute top-3/4 left-1/2 w-56 h-56 bg-blue-25 rounded-full"></div>
    </div>

    <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-2 sm:p-4 md:p-6">
      {/* Enhanced Emergency SOS Floating Button */}
      <button
        onClick={() => setShowSOSModal(true)}
        className="fixed bottom-6 right-6 z-40 w-20 h-20 bg-red-600 rounded-full shadow-2xl hover:shadow-red-500/60 transform hover:scale-110 transition-all duration-300 animate-pulse border-4 border-white group"
        title="Emergency SOS"
      >
        <div className="flex flex-col items-center justify-center h-full relative">
          <span className="text-white font-bold text-lg group-hover:scale-110 transition-transform duration-300">SOS</span>
          <div className="w-3 h-3 bg-white rounded-full animate-ping group-hover:animate-pulse"></div>
        </div>
      </button>

      {/* Header */}
      <div className="text-center mb-4 sm:mb-6 md:mb-8 animate-fade-in-up w-full max-w-screen-2xl px-2 sm:px-4">
        <div className="inline-flex flex-col sm:flex-row items-center gap-3 sm:gap-4 mb-4">
          {/* Simple Awesome Logo */}

          <div className="text-center sm:text-left">
            <div className="relative">
              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-black leading-tight transform hover:scale-105 transition-all duration-700 group drop-shadow-2xl">
                <span className="bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 bg-clip-text text-transparent group-hover:from-blue-500 group-hover:via-sky-500 group-hover:to-cyan-500 transition-all duration-700 relative">
                  ClimateGuard
                  <div className="absolute -inset-2 bg-gradient-to-r from-blue-400/20 via-sky-400/20 to-cyan-400/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                </span>
                <span className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-500 to-sky-500 bg-clip-text text-transparent ml-3 group-hover:from-blue-400 group-hover:to-sky-400 transition-all duration-500 relative z-10">AI</span>
              </h1>
              <div className="absolute -top-4 -left-4 w-8 h-8 bg-gradient-to-r from-blue-400 to-sky-400 rounded-full opacity-60 animate-ping"></div>
              <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full opacity-40 animate-pulse"></div>
            </div>
          </div>
        </div>
        <p className="text-slate-600 text-sm sm:text-base md:text-lg max-w-lg mx-auto font-medium px-2 sm:px-4">
          {t("subtitle")}
        </p>
      </div>

      {/* Enhanced Main Card */}
      <div className="w-full max-w-md sm:max-w-lg md:max-w-4xl lg:max-w-6xl xl:max-w-7xl bg-gradient-to-br from-white/80 via-white/70 to-white/60 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/60 p-4 sm:p-6 md:p-8 animate-fade-in-up animation-delay-300 transform hover:scale-[1.02] hover:shadow-3xl transition-all duration-700 hover:border-white/80">
        {status && (status === t("reportSubmitted") || status === t("savedOffline")) ? (
          <div className="text-center animate-fade-in">
            <div className="w-24 h-24 bg-gradient-to-r from-emerald-400 via-green-500 to-teal-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl transform hover:scale-110 transition-all duration-500 animate-bounce">
              <span className="text-white text-4xl font-bold animate-pulse">✓</span>
            </div>
            <h3 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent mb-6">{status}</h3>
            <button
              className="px-10 py-4 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 text-white font-bold rounded-2xl shadow-2xl hover:shadow-3xl transform hover:scale-105 hover:from-emerald-600 hover:via-green-600 hover:to-teal-600 transition-all duration-500 group"
              onClick={() => {
                setStatus("");
                setHazard(null);
                setMedia(null);
              }}
            >
              <span className="group-hover:tracking-wider transition-all duration-300">{t("reportAnother")}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hazard Type Selection */}
            <div className="text-center">
              <h2 className="text-xl font-semibold text-slate-800 mb-8">{t("selectHazardType")}</h2>
              <div className="flex flex-col sm:flex-row gap-12 justify-center items-center">
                <button
                  className={`w-full sm:w-auto min-w-[200px] px-8 py-6 sm:px-10 sm:py-8 rounded-3xl font-bold text-lg shadow-2xl transform hover:scale-105 hover:shadow-3xl transition-all duration-500 border-4 group ${
                    hazard === "flood"
                      ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white ring-6 ring-blue-400 shadow-blue-500/60 border-blue-500"
                      : "bg-gradient-to-br from-blue-50 to-indigo-100 text-slate-700 hover:from-blue-100 hover:to-indigo-200 backdrop-blur-sm border-blue-200/60 hover:border-blue-400 hover:shadow-blue-500/30"
                  }`}
                  onClick={() => setHazard("flood")}
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-lg font-bold">{t("reportFlood")}</span>
                  </div>
                </button>
                <button
                  className={`w-full sm:w-auto min-w-[200px] px-8 py-6 sm:px-10 sm:py-8 rounded-3xl font-bold text-lg shadow-2xl transform hover:scale-105 hover:shadow-3xl transition-all duration-500 border-4 group ${
                    hazard === "cyclone"
                      ? "bg-gradient-to-r from-red-600 to-red-700 text-white ring-6 ring-red-400 shadow-red-500/60 border-red-500"
                      : "bg-gradient-to-br from-purple-50 to-pink-100 text-slate-700 hover:from-purple-100 hover:to-pink-200 backdrop-blur-sm border-purple-200/60 hover:border-purple-400 hover:shadow-purple-500/30"
                  }`}
                  onClick={() => setHazard("cyclone")}
                >
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-lg font-bold">{t("reportCyclone")}</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Media Upload */}
            <div className="space-y-3">
              <label className="block text-slate-700 font-medium text-center flex items-center justify-center gap-2">
                <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
                  <span className="text-sm">📎</span>
                </div>
                {t("attachEvidence")}
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept="image/*,video/*"
                  capture
                  onChange={handleMedia}
                  className="w-full p-4 bg-white/60 border-2 border-dashed border-slate-300 rounded-xl text-slate-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                {media && (
                  <div className="mt-3 p-3 bg-green-100 rounded-lg border border-green-300 animate-fade-in">
                    <span className="text-green-800 text-sm flex items-center gap-2">
                      <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                        <span className="text-xs text-white">✓</span>
                      </div>
                      {media.name}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Enhanced Location Detection */}
            <div className="bg-white/60 rounded-xl p-4 backdrop-blur-sm border border-white/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-slate-700 font-medium flex items-center gap-2">
                  <div className="w-5 h-5 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-xs">📍</span>
                  </div>
                  Location Detection
                </span>
                <div className={`w-3 h-3 rounded-full shadow-sm ${
                  locationStatus === 'success' ? 'bg-green-400' :
                  locationStatus === 'detecting' ? 'bg-blue-400 animate-pulse' :
                  'bg-red-400'
                }`}></div>
              </div>

              {/* Auto-detection status */}
              <div className="mb-3">
                {isDetectingLocation ? (
                  <div className="flex items-center gap-2 text-blue-600 text-sm">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    Auto-detecting location...
                  </div>
                ) : locationStatus === 'success' ? (
                  <div className="flex items-center gap-2 text-green-600 text-sm">
                    <span>✅</span>
                    Location detected successfully
                  </div>
                ) : locationStatus === 'denied' ? (
                  <div className="flex items-center gap-2 text-red-600 text-sm">
                    <span>🚫</span>
                    Location permission denied
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-orange-600 text-sm">
                    <span>⚠️</span>
                    Unable to detect location
                  </div>
                )}
              </div>

              {/* Location coordinates */}
              {location && (
                <div className="text-slate-600 text-sm mb-2 font-mono bg-slate-100 p-2 rounded">
                  📍 {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                </div>
              )}

              {/* Connection status */}
              <div className={`text-xs mb-3 ${offline ? "text-red-600" : "text-green-600"}`}>
                {offline ? "🔴 Offline Mode" : "🟢 Online"}
              </div>

              {/* Manual location button */}
              {(locationStatus === 'failed' || locationStatus === 'denied') && !isDetectingLocation && (
                <div className="space-y-2">
                  <button
                    onClick={() => setShowManualMap(true)}
                    className="w-full px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105"
                  >
                    📍 Set Location Manually
                  </button>
                  <button
                    onClick={retryAutoDetection}
                    className="w-full px-4 py-2 bg-gray-500 text-white text-sm font-medium rounded-lg hover:bg-gray-600 transition-all duration-200"
                  >
                    🔄 Try Auto-Detection Again
                  </button>
                </div>
              )}

              {/* Manual map picker */}
              {showManualMap && (
                <div className="mt-4 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200 animate-fade-in">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-yellow-800 text-sm font-medium">Select Location on Map</span>
                  </div>
                  <div className="w-full">
                    <MapPicker onPick={handleMapPick} />
                  </div>
                  <button
                    onClick={() => setShowManualMap(false)}
                    className="mt-3 w-full px-3 py-2 bg-gray-500 text-white text-xs rounded hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Status message */}
              {status && !location && (
                <div className="mt-3 p-2 bg-blue-50 rounded-lg border border-blue-200">
                  <span className="text-blue-800 text-xs">{status}</span>
                </div>
              )}
            </div>

            {/* Voice Recording Section */}
            <div className="bg-white/60 rounded-xl p-4 backdrop-blur-sm border border-white/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-slate-700 font-medium flex items-center gap-2">
                  <div className="w-5 h-5 bg-purple-100 rounded-lg flex items-center justify-center">
                    <span className="text-sm">🎤</span>
                  </div>
                  Voice Report (Optional)
                </span>
                <button
                  onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                    isRecording
                      ? 'bg-gray-600 text-white animate-pulse'
                      : 'bg-gray-500 text-white hover:bg-gray-600'
                  }`}
                >
                  {isRecording ? '🔴 Recording...' : '🎤 Start Recording'}
                </button>
              </div>

              {voiceText && (
                <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="text-sm text-purple-600 mb-1">Voice Transcript:</div>
                  <div className="text-purple-800">{voiceText}</div>
                </div>
              )}

              <div className="text-xs text-slate-500 mt-2">
                💡 Click the microphone to record your report description hands-free
              </div>
            </div>

            {/* Enhanced Submit Button */}
            <button
              className="w-full py-5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white font-bold rounded-2xl shadow-2xl hover:shadow-3xl transform hover:scale-105 hover:from-emerald-600 hover:via-teal-600 hover:to-cyan-600 transition-all duration-700 disabled:opacity-50 disabled:cursor-not-allowed group"
              onClick={submitReport}
              disabled={!hazard}
            >
              <div className="flex items-center justify-center gap-3">
                <span className="text-lg group-hover:tracking-wider transition-all duration-300">Submit Hazard Report</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Enhanced Footer */}
      <div className="mt-4 sm:mt-6 md:mt-8 w-full max-w-md sm:max-w-lg md:max-w-4xl lg:max-w-6xl xl:max-w-7xl bg-gradient-to-r from-white/60 via-white/50 to-white/40 backdrop-blur-xl rounded-3xl p-4 sm:p-6 border border-white/40 animate-fade-in-up animation-delay-600 transform hover:scale-[1.02] hover:from-white/70 hover:via-white/60 hover:to-white/50 transition-all duration-500 shadow-xl hover:shadow-2xl">
        {/* Enhanced Profile and Tutorials Buttons */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <button
            onClick={() => setShowProfile(true)}
            className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-sky-400 to-blue-500 text-white rounded-xl hover:from-sky-500 hover:to-blue-600 hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl group"
          >
            <span className="font-semibold group-hover:tracking-wide transition-all duration-300">Profile</span>
          </button>
          <button
            onClick={() => setShowTutorials(true)}
            className="flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-emerald-400 to-teal-500 text-white rounded-xl hover:from-emerald-500 hover:to-teal-600 hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl group"
          >
            <span className="font-semibold group-hover:tracking-wide transition-all duration-300">Tutorials</span>
          </button>
        </div>
        {/* Language Switcher */}
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
            <span className="text-sm">🌐</span>
          </div>
          <span className="text-slate-700 font-medium">{t("language")}:</span>
          <select
            className="bg-white/80 border border-slate-300 rounded-lg px-3 py-1 text-slate-700 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm"
            value={i18n.language}
            onChange={e => i18n.changeLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="ta">தமிழ்</option>
            <option value="bn">বাংলா</option>
            <option value="hi">हिन्दी</option>
            <option value="te">తెలుగు</option>
            <option value="ml">മലയാളം</option>
          </select>
        </div>

        {/* Smart Recommendations */}
        {smartRecommendations.length > 0 && (
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="w-6 h-6 bg-blue-100 rounded-lg flex items-center justify-center">
                <span className="text-sm">🧠</span>
              </div>
              <span className="text-slate-700 font-medium">Smart Recommendations</span>
            </div>
            <div className="space-y-2">
              {smartRecommendations.map((rec, index) => (
                <div key={index} className="p-3 bg-blue-50 rounded-lg border border-blue-200 animate-fade-in">
                  <span className="text-blue-800 text-sm">{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Alerts */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-6 h-6 bg-red-100 rounded-lg flex items-center justify-center">
              <span className="text-sm">🔔</span>
            </div>
            <span className="text-slate-700 font-medium">{t("alerts")}</span>
          </div>
          {alerts.length > 0 ? (
            <div className="space-y-2">
              {alerts.map(a => (
                <div key={a.id} className="p-3 bg-red-100 rounded-lg border border-red-300 animate-fade-in">
                  <span className="text-red-800 text-sm">{a.message}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-slate-500 text-sm">{t("noAlerts")}</div>
          )}
        </div>
      </div>
    </div>

    {/* Profile Modal */}
    {showProfile && (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
        <div className="bg-white/90 backdrop-blur-xl rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-white/50">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-sky-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <span className="text-3xl text-white">👤</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">{userData?.name || "ClimateGuard User"}</h3>
            <p className="text-slate-600 mb-6">User Profile</p>

            <div className="space-y-4 text-left">
              <div className="flex items-center gap-3 p-3 bg-sky-50 rounded-lg">
                <div className="w-8 h-8 bg-sky-100 rounded-full flex items-center justify-center">
                  <span className="text-sm">👤</span>
                </div>
                <div>
                  <div className="text-sm text-slate-500">Username</div>
                  <div className="text-slate-800">{userData?.name || "Not available"}</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-sm">📱</span>
                </div>
                <div>
                  <div className="text-sm text-slate-500">Phone</div>
                  <div className="text-slate-800">+91 {userData?.phone || "Not available"}</div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  localStorage.removeItem('climateGuardUser');
                  router.push('/login');
                }}
                className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                {t("logout")}
              </button>
              <button
                onClick={() => setShowProfile(false)}
                className="flex-1 py-3 bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Emergency SOS Modal */}
    {showSOSModal && (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-red-200 transform transition-all duration-500 ease-out animate-pulse scale-95 hover:scale-100">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-red-400 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg animate-pulse">
              <span className="text-3xl text-white">🚨</span>
            </div>
            <h3 className="text-2xl font-bold text-red-800 mb-2">EMERGENCY SOS</h3>
            <p className="text-red-600 mb-6 font-semibold">Immediate assistance will be dispatched!</p>

            <div className="space-y-4 text-left">
              {/* Current Location Display */}
              <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <span className="text-sm">📍</span>
                </div>
                <div>
                  <div className="text-sm text-red-600 font-medium">Your Location</div>
                  <div className="text-red-800 text-sm font-mono">
                    {location ? `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}` : "Location not available"}
                  </div>
                </div>
              </div>

              {/* Emergency Description */}
              <div>
                <label className="block text-red-700 font-medium mb-2">Emergency Description (Optional)</label>
                <textarea
                  value={sosDescription}
                  onChange={(e) => setSosDescription(e.target.value)}
                  placeholder="Describe the emergency situation..."
                  className="w-full px-4 py-3 border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
                  rows={3}
                />
              </div>

              {/* Emergency Photo/Video */}
              <div>
                <label className="block text-red-700 font-medium mb-2">Attach Evidence (Optional)</label>
                <input
                  type="file"
                  accept="image/*,video/*"
                  capture
                  onChange={handleSOSMedia}
                  className="w-full p-3 bg-red-50 border-2 border-dashed border-red-300 rounded-lg text-red-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-red-500 file:text-white hover:file:bg-red-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-400"
                />
                {sosMedia && (
                  <div className="mt-2 p-2 bg-red-100 rounded-lg border border-red-300">
                    <span className="text-red-800 text-sm flex items-center gap-2">
                      <span>📎</span>
                      {sosMedia.name}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSOSModal(false)}
                className="flex-1 py-3 bg-gray-500 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                disabled={sosSending}
              >
                Cancel
              </button>
              <button
                onClick={sendSOS}
                disabled={sosSending}
                className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-700 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 disabled:opacity-50 animate-pulse"
              >
                {sosSending ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Sending...
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span>🚨</span>
                    SEND SOS
                  </div>
                )}
              </button>
            </div>

            <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-yellow-800 text-xs text-center">
                ⚠️ This will alert emergency services and your emergency contacts immediately
              </p>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Emergency Tutorials Modal */}
    {showTutorials && (
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-lg w-full mx-4 shadow-2xl border border-green-200 max-h-[80vh] overflow-y-auto">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <span className="text-3xl text-white">{tutorials[currentTutorial].icon}</span>
            </div>
            <h3 className="text-2xl font-bold text-green-800 mb-2">{tutorials[currentTutorial].title}</h3>
            <p className="text-green-600 mb-6">Essential safety tips and preparedness guide</p>

            <div className="space-y-3 text-left mb-6">
              {tutorials[currentTutorial].content.map((tip, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs text-green-600 font-bold">{index + 1}</span>
                  </div>
                  <span className="text-green-800 text-sm leading-relaxed">{tip}</span>
                </div>
              ))}
            </div>

            {/* Tutorial Navigation */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={prevTutorial}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all duration-300"
              >
                <span>⬅️</span>
                Previous
              </button>

              <div className="flex gap-2">
                {tutorials.map((_, index) => (
                  <div
                    key={index}
                    className={`w-3 h-3 rounded-full ${
                      index === currentTutorial ? 'bg-green-500' : 'bg-gray-300'
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={nextTutorial}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all duration-300"
              >
                Next
                <span>➡️</span>
              </button>
            </div>

            <button
              onClick={() => setShowTutorials(false)}
              className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              Close Tutorials
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Unauthorized Location Popup */}
    {showUnauthorizedPopup && (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 animate-fade-in">
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-white/50 transform transition-all duration-500 ease-out animate-pulse scale-95 hover:scale-100">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-r from-red-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <span className="text-3xl text-white">🚫</span>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-4">Unauthorized Location</h3>
            <p className="text-slate-600 mb-6">Please select a location within India.</p>

            <button
              onClick={() => setShowUnauthorizedPopup(false)}
              className="w-full py-3 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )}
  </div>
);
}
