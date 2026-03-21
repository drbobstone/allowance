from firebase_functions import scheduler_fn, logger
from firebase_admin import initialize_app, firestore
import datetime
import pytz

initialize_app()

@scheduler_fn.on_schedule(schedule="0 5 * * *", timezone="America/Denver")
def process_recurring_transactions(event: scheduler_fn.ScheduledEvent) -> None:
    # Initialize explicit allowancedb database reference
    db = firestore.client()
    db._database = "allowancedb"
    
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
    
    logger.info(f"Running process_recurring_transactions for dayOfWeek: {js_weekday}")
    
    recurring_ref = db.collection("recurring_transactions")
    # Using 'dayOfWeek' as saved in Firestore
    query = recurring_ref.where("dayOfWeek", "==", js_weekday)
    results = query.stream()
    
    for doc in results:
        data = doc.to_dict()
        recurring_id = doc.id
        child_id = data.get("childId")
        if not child_id:
            logger.error(f"Skipping {recurring_id} because childId is missing")
            continue
            
        description = data.get("description", "Recurring Allowance")
        
        try:
            amount = float(data.get("amount", 0))
        except (ValueError, TypeError):
            amount = 0.0
            
        amount_type = data.get("amountType", "fixed")
        
        if amount_type == "age-based":
            birth_date_str = data.get("birthDate")
            if birth_date_str:
                try:
                    # Parse YYYY-MM-DD
                    birth_date = datetime.datetime.strptime(birth_date_str, "%Y-%m-%d").date()
                    # Calculate age in years
                    age = now.date().year - birth_date.year - ((now.date().month, now.date().day) < (birth_date.month, birth_date.day))
                    amount = float(age)  # $1 per year
                    description = f"{description} (Age {age})"
                except Exception as e:
                    logger.error(f"Error calculating age for {recurring_id}: {e}")
                    # Fallback to 0 if we can't calculate
                    amount = 0
            else:
                amount = 0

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
                    logger.info(f"Skipping {recurring_id} for child {child_id}, already processed today.")
                    continue

        logger.info(f"Processing recurring transaction {recurring_id} for child {child_id} for amount {amount}")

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
        batch.set(child_ref, {
            "balance": firestore.Increment(amount)
        }, merge=True)
        
        # 3. Update lastProcessedDate on recurring transaction
        batch.update(doc.reference, {
            "lastProcessedDate": firestore.SERVER_TIMESTAMP
        })
        
        batch.commit()
        logger.info(f"Successfully processed {recurring_id}")

