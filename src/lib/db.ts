import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  getDoc,
  query,
  orderBy,
  runTransaction,
  deleteDoc,
  Timestamp,
  addDoc
} from 'firebase/firestore';
import { db } from './firebase';

export interface Child {
  id: string;
  name: string;
  balance: number;
}

export interface Transaction {
  id: string;
  amount: number;
  description: string;
  date: Timestamp;
  type: 'one-off' | 'recurring';
}

export interface RecurringTransaction {
  id: string;
  childId: string;
  amount: number;
  description: string;
  dayOfWeek: number; // 0-6 for Sun-Sat
}

// ---------------------------
// Children & Dashboard
// ---------------------------
export const getChildren = (callback: (children: Child[]) => void) => {
  const childrenRef = collection(db, 'children');
  return onSnapshot(childrenRef, (snapshot) => {
    const children = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Child[];
    callback(children);
  });
};

export const createInitialChildren = async () => {
  const margotRef = doc(db, 'children', 'margot');
  const zoeRef = doc(db, 'children', 'zoe');
  
  const margotSnap = await getDoc(margotRef);
  if (!margotSnap.exists()) {
    await setDoc(margotRef, { name: 'Margot', balance: 0 });
  }
  
  const zoeSnap = await getDoc(zoeRef);
  if (!zoeSnap.exists()) {
    await setDoc(zoeRef, { name: 'Zoe', balance: 0 });
  }
};

export const getChild = (childId: string, callback: (child: Child | null) => void) => {
  const childRef = doc(db, 'children', childId);
  return onSnapshot(childRef, (docSnap) => {
    if (docSnap.exists()) {
      callback({ id: docSnap.id, ...docSnap.data() } as Child);
    } else {
      callback(null);
    }
  });
};

// ---------------------------
// Transactions
// ---------------------------
export const getTransactions = (childId: string, callback: (transactions: Transaction[]) => void) => {
  const transactionsRef = collection(db, `children/${childId}/transactions`);
  const q = query(transactionsRef, orderBy('date', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    const transactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Transaction[];
    callback(transactions);
  });
};

export const addTransaction = async (childId: string, amount: number, description: string, type: 'one-off' | 'recurring', customDate?: Date) => {
  const childRef = doc(db, 'children', childId);
  const transactionsRef = collection(db, `children/${childId}/transactions`);

  try {
    await runTransaction(db, async (transaction) => {
      const childDoc = await transaction.get(childRef);
      if (!childDoc.exists()) {
        throw new Error("Child does not exist!");
      }

      const currentBalance = childDoc.data().balance || 0;
      const newBalance = currentBalance + amount;

      // Add the new transaction document
      const newTransactionRef = doc(transactionsRef);
      transaction.set(newTransactionRef, {
        amount,
        description,
        date: customDate ? Timestamp.fromDate(customDate) : Timestamp.now(),
        type
      });

      // Update the child's balance
      transaction.update(childRef, { balance: newBalance });
    });
  } catch (e) {
    console.error("Transaction failed: ", e);
    throw e;
  }
};

// ---------------------------
// Recurring Transactions
// ---------------------------
export const getRecurringTransactions = (callback: (transactions: RecurringTransaction[]) => void) => {
  const recurringRef = collection(db, 'recurring_transactions');
  return onSnapshot(recurringRef, (snapshot) => {
    const transactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as RecurringTransaction[];
    callback(transactions);
  });
};

export const addRecurringTransaction = async (childId: string, amount: number, description: string, dayOfWeek: number) => {
  const recurringRef = collection(db, 'recurring_transactions');
  await addDoc(recurringRef, {
    childId,
    amount,
    description,
    dayOfWeek
  });
};

export const deleteRecurringTransaction = async (id: string) => {
  const recurringRef = doc(db, 'recurring_transactions', id);
  await deleteDoc(recurringRef);
};
