# Echoplex - Citizen Disaster Reporting App

A Next.js-based citizen reporting application for disaster management, allowing users to report hazards and receive location-based alerts.

## 🚀 Features

- **Real-time Hazard Reporting**: Submit flood and cyclone reports with media attachments
- **Location Services**: GPS-based location detection with manual override
- **Push Notifications**: Browser notifications for emergency alerts
- **Offline Mode**: Store reports offline and sync when connection is restored
- **Multi-language Support**: Available in English, Tamil, Bengali, Hindi, Telugu, and Malayalam
- **Interactive Maps**: Leaflet-based mapping with heatmap visualization

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with TypeScript
- **UI**: Tailwind CSS
- **Maps**: Leaflet with React-Leaflet and Leaflet.Heat
- **Internationalization**: react-i18next
- **State Management**: React hooks
- **Offline Support**: IndexedDB (idb-keyval)

## 🏃‍♂️ Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**:
```bash
git clone <repository-url> echoplex
cd echoplex
```

2. **Install dependencies**:
```bash
npm install
```

3. **Start the development server**:
```bash
npm run dev
```

The application will be available at: **http://localhost:3000**

## 📋 Available Scripts

- `npm run dev` - Start development server with turbopack
- `npm run build` - Build for production with turbopack
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## 🔧 API Endpoints

- `POST /api/reports` - Submit hazard reports
- `GET /api/reports` - Fetch all reports
- `POST /api/alerts` - Get location-based alerts
- `POST /api/auth/send-otp` - Send OTP for login
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/signup-send-otp` - Send OTP for signup
- `POST /api/auth/signup-verify-otp` - Verify signup OTP

## 📱 Key Features

### Hazard Reporting
- Submit reports for floods, cyclones, and other disasters
- Attach photos and videos to reports
- GPS-based location detection
- Manual location override option

### Alert System
- Receive location-based emergency alerts
- Browser push notifications
- Multi-language alert messages

### Offline Functionality
- Store reports locally when offline
- Automatic sync when connection is restored
- Cached map data for offline viewing

### Accessibility
- Multi-language support for Indian languages
- Responsive design for mobile and desktop
- Keyboard navigation support

## 🌍 Supported Languages

- English (en)
- Tamil (ta)
- Bengali (bn)
- Hindi (hi)
- Telugu (te)
- Malayalam (ml)

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is designed for disaster management and emergency response coordination.

## 🆘 Emergency Use

This application is designed to help citizens report disasters and receive emergency alerts. In case of actual emergencies, please also contact local emergency services directly.
