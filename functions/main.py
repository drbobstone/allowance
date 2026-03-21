from firebase_functions import scheduler_fn
from firebase_admin import initialize_app, firestore
import datetime
import pytz

initialize_app()

@scheduler_fn.on_schedule(schedule="every day 05:00", timezone="America/Denver")
def process_recurring_transactions(event: scheduler_fn.ScheduledEvent) -> None:
    db = firestore.client()
    
    # Get current day of week in MST
    mst_tz = pytz.timezone('America/Denver')
    now = datetime.datetime.now(mst_tz)
    
    # Python weekday is 0-6 for Mon-Sun, but JS getDay() is 0-6 for Sun-Sat
    # JS: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    # Python: 0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun
    # Map Python's weekday to JS format since our UI saves it in JS format
    python_weekday = now.weekday()
    js_weekday = (python_weekday + 1) % 7
    
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    print(f"Running process_recurring_transactions for dayOfWeek: {js_weekday}")
    
    recurring_ref = db.collection("recurring_transactions")
    # Using 'dayOfWeek' as saved in Firestore
    query = recurring_ref.where("dayOfWeek", "==", js_weekday)
    results = query.stream()
    
    for doc in results:
        data = doc.to_dict()
        recurring_id = doc.id
        child_id = data.get("childId")
        amount = data.get("amount", 0)
        description = data.get("description", "Recurring Allowance")
        
        # Check idempotency: Have we already processed this today?
        last_processed = data.get("lastProcessedDate")
        
        if last_processed:
            # lastProcessedDate could be a Firestore Datetime or timestamp. 
            # We need to compare its date in MST to today_start.
            if isinstance(last_processed, datetime.datetime):
                # Ensure it's timezone aware
                if last_processed.tzinfo is None:
                    last_processed = pytz.utc.localize(last_processed)
                last_processed_mst = last_processed.astimezone(mst_tz)
                
                if last_processed_mst >= today_start:
                    print(f"Skipping {recurring_id} for child {child_id}, already processed today.")
                    continue

        print(f"Processing recurring transaction {recurring_id} for child {child_id} for amount {amount}")

        batch = db.batch()
        
        # 1. Add new transaction to child's transactions subcollection
        new_transaction_ref = db.collection("children").document(child_id).collection("transactions").document()
        batch.set(new_transaction_ref, {
            "amount": amount,
            "description": description,
            "date": firestore.SERVER_TIMESTAMP,
            "createdAt": firestore.SERVER_TIMESTAMP,
            "type": "recurring",
            "recurringTransactionId": recurring_id
        })
        
        # 2. Increment child's balance
        child_ref = db.collection("children").document(child_id)
        batch.update(child_ref, {
            "balance": firestore.Increment(amount)
        })
        
        # 3. Update lastProcessedDate on recurring transaction
        batch.update(doc.reference, {
            "lastProcessedDate": firestore.SERVER_TIMESTAMP
        })
        
        batch.commit()
        print(f"Successfully processed {recurring_id}")

