# Prompts to Build Allowance App

Here are the sequential prompts to use with Cline and Gemini to build the Allowance App using React (Vite) and Firebase. These prompts break down the work into logical, manageable steps.

---

## Prerequisite: Setup Firebase manually
*Before using these prompts, you will need to log into the Firebase Console (console.firebase.google.com), create a new project called "Allowance", and enable:
1.  **Authentication**: Enable the Google Sign-In provider.
2.  **Firestore Database**: Create a database in test mode (we will add security rules later).
3.  **Functions**: (Requires the Blaze plan on Firebase for the cron job, but it is free for small usage).
4.  Get your Firebase config object from the project settings.*

---

## Prompt 1: Project Initialization and Setup

**Objective**: Scaffolding the basic Vite React app, installing Firebase, and setting up Tailwind CSS for styling.

```md
<task>
I am building an Allowance app for my children (Margot and Zoe). 
I want to use React with Vite and Tailwind CSS.
Please execute the following steps:
1. Initialize a new Vite React project using TypeScript in the current directory.
2. Install Tailwind CSS, PostCSS, and Autoprefixer, and configure the tailwind.config.js and index.css files properly.
3. Install `firebase` and `react-router-dom` (for routing between pages).
4. Create a file `src/lib/firebase.ts` and set up the Firebase app initialization. Leave placeholders for the Firebase configuration variables (I will fill them in via a .env file later).
5. Clean up the default App.tsx file so it simply outputs "Allowance App Running" styled with a Tailwind text class.
6. Verify the dev server runs locally without errors.
</task>
```

---

## Prompt 2: Authentication and Layout

**Objective**: Building the Google Login flow and restricting the app to you and your wife.

```md
<task>
Continuing with the Allowance app, let's add Google Authentication using Firebase.
1. Create a `src/context/AuthContext.tsx` file that uses Firebase Auth. We only want to allow specific Google accounts to log in. Please hardcode a list of `ALLOWED_EMAILS` (you can use "placeholder1@gmail.com" and "placeholder2@gmail.com" for now). Only set the user in the context if their email is in that list; otherwise, sign them out and show an error.
2. Create a generic Layout component (`src/components/Layout.tsx`) that has a simple top navigation bar with the app title and a "Logout" button. This layout should wrap all authenticated pages.
3. Create a Login page (`src/pages/Login.tsx`) with a "Sign in with Google" button styled nicely for mobile.
4. Update `App.tsx` to set up `react-router-dom`. Add routes: a protected route for the main app (wrapped in the Layout) and a public route for the Login page. Redirect unauthenticated users to the Login page.
</task>
```

---

## Prompt 3: Firestore Database Setup & Dashboard

**Objective**: Creating the data models and the initial landing page showing the children.

```md
<task>
Let's build the Dashboard for the Allowance app, showing the balances for Margot and Zoe.
1. In Firestore, we will have a collection called `children`. Each document should represent a child (e.g., Margot, Zoe) and have a `name` and a `balance` field (number).
2. Create a file `src/lib/db.ts` to hold our Firestore helper functions. Write a function `getChildren()` that fetches the documents from the `children` collection in real-time using `onSnapshot`.
3. Create a `Dashboard.tsx` page. It should call `getChildren()` and render a simple list or grid showing Margot and Zoe with their current balances. 
4. The items in the list should be clickable, navigating to `/child/:id` (e.g., `/child/margot`).
5. Ensure the Dashboard looks good on a mobile screen (iPhone) using Tailwind. Add a temporary button to create the Margot and Zoe documents in Firestore if they don't exist yet (for development purposes).
</task>
```

---

## Prompt 4: Child Detail Page & Transactions List

**Objective**: Showing the transaction history for a specific child.

```md
<task>
Let's build the Child Detail Page (`src/pages/ChildDetail.tsx`).
1. This page receives the child's ID via the URL. It should fetch the child's details (name, current balance) from Firestore.
2. In Firestore, we will have a subcollection under each child called `transactions`. Each transaction document should have: `amount` (number, positive for credit, negative for debit), `description` (string), `date` (timestamp), and `type` ("one-off" or "recurring").
3. Update `src/lib/db.ts` to include a function `getTransactions(childId)` that listens to the `transactions` subcollection in real-time, ordered by date descending.
4. On the Child Detail Page, display the current balance at the top prominently.
5. Below the balance, display a list of their recent transactions, showing the date, description, and amount (colored green for credits, red for debits). 
6. Add a "Back" button in the navigation to return to the Dashboard.
</task>
```

---

## Prompt 5: Adding One-Off Transactions

**Objective**: Building the form to add or subtract money manually.

```md
<task>
I need the ability to add one-off transactions for a child (e.g., birthday money, or a purchase).
1. On the `ChildDetail.tsx` page, add two buttons below the balance: "Add Funds" (Credit) and "Record Spend" (Debit).
2. Create a reusable modal or a separate page/form for adding a transaction. The form should ask for an `amount` and a `description`.
3. Write a function in `src/lib/db.ts` called `addTransaction(childId, amount, description, type)`. 
   * CRITICAL: This function MUST use a Firestore Transaction or Batch to do two things simultaneously:
     a) Add the new transaction document to the `transactions` subcollection.
     b) Update the `balance` field on the main child document by adding/subtracting the amount.
4. Hook the form up to this function. When submitted, the UI should automatically reflect the new balance and the new transaction because of our real-time listeners.
</task>
```

---

## Prompt 6: Managing Recurring Transactions

**Objective**: Creating the UI to define weekly allowances.

```md
<task>
I need to manage recurring transactions (allowances) for each child (e.g., $8 every Saturday).
1. Create a root-level Firestore collection called `recurring_transactions`. A document here should look like: `childId` (string), `amount` (number), `description` (string, e.g., "Weekly Allowance"), `dayOfWeek` (number, 0-6 for Sun-Sat).
2. Create a new page `src/pages/RecurringTransactions.tsx` accessible via a link in the Layout navigation.
3. This page should list all current recurring transactions, showing which child it's for, the amount, and the day of the week.
4. Add a form to this page to create a new recurring transaction (Select Child, Amount, Description, Day of Week). Write the corresponding add/delete functions in `src/lib/db.ts`.
</task>
```

---

## Prompt 7: The Daily Scheduled Job (Firebase Functions)

**Objective**: Setting up the cron job that automatically applies the recurring allowances.

```md
<task>
I need a daily job to process the recurring transactions and apply them as real transactions.
1. Initialize Firebase Functions in the project by running `firebase init functions` (choose Python). This will create a `functions` directory with a `main.py` and `requirements.txt`.
2. In the `functions/main.py` file, create a 2nd Gen Cloud Function scheduled to run every day at 5:00 AM MST (`schedule="every day 05:00", timezone="America/Denver"`).
3. The function must be idempotent. The logic should:
   a) Determine what day of the week today is (0-6) in MST.
   b) Query the `recurring_transactions` collection for any documents where `dayOfWeek` equals today.
   c) For each matching recurring transaction, check if a transaction for this specific recurring transaction has already been created today (e.g., by checking for an existing transaction with the same `recurringTransactionId` and today's date, or by storing the last processed date on the recurring transaction document).
   d) If a transaction for today already exists, skip it and exit with success for that record. If not, use a Firestore Batch to:
      - Add a new document to the child's `transactions` subcollection with the amount, description, current timestamp, type: "recurring", and the `recurringTransactionId` for idempotency tracking.
      - Increment the child's `balance` by the amount.
      - Update the `lastProcessedDate` on the recurring transaction document.
   e) Commit the batch.
4. Please write the complete Python code for this function, handling timezones (MST/America/Denver) appropriately and ensuring the idempotency logic is robust so running it multiple times a day only ever creates one transaction per recurring allowance. Make sure to use the `firebase_admin` and `firebase_functions` Python SDKs.
</task>
```

---

## Prompt 8: Deployment to Firebase Hosting

**Objective**: Building and deploying the app and functions to Firebase to get the final live URL.

```md
<task>
I'm ready to deploy the Allowance app to Firebase Hosting and deploy my Firebase Functions so I can share the live URL with my wife.
1. Run `firebase init hosting` to configure Firebase Hosting for the Vite app (set the public directory to `dist`, configure as a single-page app, do not overwrite `index.html`, and do not set up GitHub Actions yet).
2. Build the Vite app for production by running `npm run build` or `npm run build` using the appropriate package manager.
3. Deploy both the frontend hosting and the backend functions to Firebase by running `firebase deploy`.
4. Once deployment is successful, extract the final Hosting URL from the output and provide it to me so I can share it. Ensure all security rules are applied if not already done.
</task>
```

---
