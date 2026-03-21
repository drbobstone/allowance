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
  createdBy?: string;
}

export interface RecurringTransaction {
  id: string;
  childId: string;
  amount: number;
  description: string;
  dayOfWeek: number; // 0-6 for Sun-Sat
  createdBy?: string;
  amountType?: 'fixed' | 'age-based';
  birthDate?: string;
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
  // Assuming 'date' represents the actual date of the transaction and there is another field like 'createdAt'
  // But since the current model only uses 'date', and it represents the timestamp, 
  // ordering by 'date' desc implicitly handles both. If you meant to sort by a separate 'date' string and then 'createdAt' timestamp,
  // we need to adjust based on the data model. Since the data model only uses 'date' Timestamp, ordering by date desc is the only possible sort right now.
  // I will add a created_at field when creating transactions and order by it as a secondary sort.
  const q = query(transactionsRef, orderBy('date', 'desc'), orderBy('createdAt', 'desc'));
  
  return onSnapshot(q, (snapshot) => {
    const transactions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Transaction[];
    callback(transactions);
  });
};

export const deleteTransaction = async (childId: string, transactionId: string) => {
  const childRef = doc(db, 'children', childId);
  const transactionRef = doc(db, `children/${childId}/transactions`, transactionId);

  try {
    await runTransaction(db, async (transaction) => {
      const childDoc = await transaction.get(childRef);
      const transactionDoc = await transaction.get(transactionRef);
      
      if (!childDoc.exists() || !transactionDoc.exists()) {
        throw new Error("Child or Transaction does not exist!");
      }

      const txData = transactionDoc.data() as Transaction;
      const currentBalance = childDoc.data().balance || 0;
      const newBalance = currentBalance - txData.amount;

      transaction.delete(transactionRef);
      transaction.update(childRef, { balance: newBalance });
    });
  } catch (e) {
    console.error("Delete transaction failed: ", e);
    throw e;
  }
};

export const editTransaction = async (childId: string, transactionId: string, newAmount: number, newDescription: string, newDate: Date) => {
  const childRef = doc(db, 'children', childId);
  const transactionRef = doc(db, `children/${childId}/transactions`, transactionId);

  try {
    await runTransaction(db, async (transaction) => {
      const childDoc = await transaction.get(childRef);
      const transactionDoc = await transaction.get(transactionRef);
      
      if (!childDoc.exists() || !transactionDoc.exists()) {
        throw new Error("Child or Transaction does not exist!");
      }

      const txData = transactionDoc.data() as Transaction;
      const amountDiff = newAmount - txData.amount;
      
      const currentBalance = childDoc.data().balance || 0;
      const newBalance = currentBalance + amountDiff;

      transaction.update(transactionRef, {
        amount: newAmount,
        description: newDescription,
        date: Timestamp.fromDate(newDate)
      });
      transaction.update(childRef, { balance: newBalance });
    });
  } catch (e) {
    console.error("Edit transaction failed: ", e);
    throw e;
  }
};

export const addTransaction = async (childId: string, amount: number, description: string, type: 'one-off' | 'recurring', customDate?: Date, createdBy?: string) => {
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
      const transactionData: any = {
        amount,
        description,
        date: customDate ? Timestamp.fromDate(customDate) : Timestamp.now(),
        createdAt: Timestamp.now(),
        type
      };
      
      if (createdBy) {
        transactionData.createdBy = createdBy;
      }
      
      transaction.set(newTransactionRef, transactionData);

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

export const addRecurringTransaction = async (childId: string, amount: number, description: string, dayOfWeek: number, createdBy?: string, amountType: 'fixed' | 'age-based' = 'fixed', birthDate?: string) => {
  const recurringRef = collection(db, 'recurring_transactions');
  const data: any = {
    childId,
    amount,
    description,
    dayOfWeek,
    amountType
  };
  if (birthDate) data.birthDate = birthDate;
  if (createdBy) data.createdBy = createdBy;
  
  await addDoc(recurringRef, data);
};

export const deleteRecurringTransaction = async (id: string) => {
  const recurringRef = doc(db, 'recurring_transactions', id);
  await deleteDoc(recurringRef);
};
