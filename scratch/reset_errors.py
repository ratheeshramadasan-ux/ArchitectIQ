from sqlalchemy import create_engine, text

engine = create_engine("postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test")
with engine.begin() as conn:
    conn.execute(text("""
        UPDATE error_records 
        SET status = 'UNRESOLVED', retry_count = 0 
        WHERE error_code IN ('ERR_PAYMENT_GATEWAY_TIMEOUT', 'ERR_VALIDATION_SCHEMA_MISMATCH');
    """))
print("Error records reset successfully.")
