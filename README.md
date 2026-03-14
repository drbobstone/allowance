# Allowance App

A React + Vite + Firebase application built to track and manage allowances for Margot and Zoe. It includes Google Authentication to keep the app private, real-time Firestore database interactions to automatically manage ledger balances, and scheduled allowances via Firebase Functions.

## Running the App Locally

To start a local development server so you can test and build the app:

1. Open your terminal in this directory.
2. Install the Node modules (if you haven't already):
   ```bash
   npm install
   ```
3. Start the Vite server:
   ```bash
   npm run dev
   ```
4. Open your browser to the URL output in the terminal (typically `http://localhost:5173` or `http://localhost:5175`). 
   *Note: Because of Vite's hot-module reloading, any code changes you save will instantly update the browser without refreshing!*

## Deploying to Production (Cloud)

To publish your latest code changes live to the internet via Firebase Hosting:

1. **Build the production bundle**:
   ```bash
   npm run build
   ```
   *(This takes all your React code and bundles it into a highly-optimized `dist/` folder.)*

2. **Deploy to Firebase**:
   ```bash
   firebase deploy --only hosting
   ```
   *(This securely uploads your `dist/` folder to Google's CDN and makes it globally accessible.)*

*Note: If you ever get a "command not found" error for `firebase`, you need to install the Firebase CLI globally using `npm install -g firebase-tools`, and then log in using `firebase login`.*

## Important URLs

Here are your quick links to manage the app and database:

**Live Application URL**:
* [https://allowance-ca14f.web.app](https://allowance-ca14f.web.app) (Your public app URL once deployed)
* [https://allowance-ca14f.firebaseapp.com](https://allowance-ca14f.firebaseapp.com) (Alternative public app URL)

**Firebase Console (Backend Management)**:
* **Project Dashboard**: [Firebase Console](https://console.firebase.google.com/project/allowance-ca14f/overview)
* **Firestore Database**: [Database Overview](https://console.firebase.google.com/project/allowance-ca14f/firestore/data) (View and manually edit Margot and Zoe's balances or transactions)
* **Authentication**: [Users List](https://console.firebase.google.com/project/allowance-ca14f/authentication/users) (See who has signed up or manage the Google Provider settings)

## Troubleshooting

- **Firebase Error `auth/configuration-not-found`**: Your `.env` file might be missing, or Vite might need to be restarted to pick up the changes. Press `Ctrl + C` in the terminal and run `npm run dev` again.
- **Can't log in locally or on the live site**: Ensure the email address you are trying to use with Google Sign-In is exactly matched in the `VITE_ALLOWED_EMAILS` variable inside your `.env` file.