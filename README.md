<div align="center">

# 🌟 VolunteerLink  
### Smart Resource Allocation Platform

![VolunteerLink NGO Dashboard](assets/NGO%20Dashboard.jpeg)

*An intelligent, AI-powered volunteer coordination prototype designed to bridge the gap between NGOs and skilled volunteers.*

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#)
[![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](#)
[![Firebase](https://img.shields.io/badge/firebase-a08021?style=for-the-badge&logo=firebase&logoColor=ffcd34)](#)
[![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)](#)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white)](#)

</div>

<br />

## 📖 Overview

**VolunteerLink** optimizes the connection between NGOs and volunteer resources using advanced AI matching algorithms. Built for scalability and real-time interaction, this platform ensures that critical social initiatives find the right talent exactly when they need it.

---

## ✨ Key Features

| Role | Capabilities |
|------|--------------|
| 🏢 **NGOs** | Create & manage tasks, assign volunteers, review applicants, and utilize AI for smart candidate matching. |
| 🙋 **Volunteers** | Browse opportunities, track application statuses, manage profiles, and monitor personal impact metrics. |
| 🛡️ **Admins** | Comprehensive system oversight, user management, banning capabilities, and demo data initialization. |

**Platform Highlights:**
- ⚡ **Real-Time Data:** Live task feeds powered by Firestore `onSnapshot`.
- 🧠 **AI-Powered Matching:** Intelligent volunteer recommendations using server-side **Google Gemini** integration.
- 🎨 **Premium UI/UX:** Responsive, card-based interface with dynamic charts (Recharts), polished dark-mode, and smooth transitions.
- 🔐 **Secure & Scalable:** Role-based authentication and structured database rules via Firebase.

---

## 📸 Interface Showcase

<div align="center">
  <table>
    <tr>
      <td align="center"><b>Volunteer Dashboard</b></td>
      <td align="center"><b>Authentication / Login</b></td>
    </tr>
    <tr>
      <td><img src="assets/Vol%20Dashboard.jpeg" alt="Volunteer Dashboard" width="400"/></td>
      <td><img src="assets/Login.jpeg" alt="Login Page" width="400"/></td>
    </tr>
  </table>
</div>

---

## 🛠️ Technology Stack

- **Frontend:** React, Vite, React Router, Tailwind CSS, Lucide React, Recharts
- **Backend Services:** Firebase Authentication, Cloud Firestore
- **Artificial Intelligence:** Google Gemini (`@google/genai`)
- **Deployment & Architecture:** Vercel serverless API routes (`/api/ai-match.js`)

---

## 🚀 Getting Started

### 1. Environment Configuration

Create a `.env` file in the root directory based on `.env.example`. You can use either a single JSON string or split variables for Firebase.

```env
# Firebase Configuration
VITE_FIREBASE_CONFIG={"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","messagingSenderId":"...","appId":"..."}

# AI Matching Configuration
GEMINI_API_KEY=your_gemini_api_key
```

### 2. Local Setup & Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Setup Firebase:**
   - Enable Email/Password Authentication in your Firebase console.
   - Create a Firestore Database.
   - Deploy the included Firestore rules:
     ```bash
     firebase deploy --only firestore:rules
     ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```

### 3. Exploring the Demo

1. Sign up as an **Admin** or **NGO**.
2. Click **`Load Demo Data`** from the Admin dashboard to seed the database with idempotent mock profiles and tasks.
3. As an NGO, open the **AI Match** panel on a task to generate top volunteer suggestions using Gemini.
4. As a Volunteer, browse the generated tasks and apply.

---

## 🔒 Security & Rules

The repository includes version-controlled security configurations to ensure data integrity:
- 📜 `firestore.rules`: Defines read/write access based on user roles and authentication state.
- ⚙️ `firebase.json`: Configuration for Firebase CLI deployments.

<br />

<div align="center">
  <i>Developed with ❤️ for optimizing social impact.</i>
</div>
