ALTER TABLE user_credit
    ALTER COLUMN balance TYPE NUMERIC(20, 6) USING balance::NUMERIC(20, 6),
    ALTER COLUMN balance SET DEFAULT 0,
    ALTER COLUMN total_earned TYPE NUMERIC(20, 6) USING total_earned::NUMERIC(20, 6),
    ALTER COLUMN total_earned SET DEFAULT 0,
    ALTER COLUMN total_spent TYPE NUMERIC(20, 6) USING total_spent::NUMERIC(20, 6),
    ALTER COLUMN total_spent SET DEFAULT 0;

ALTER TABLE credit_transaction
    ALTER COLUMN amount TYPE NUMERIC(20, 6) USING amount::NUMERIC(20, 6),
    ALTER COLUMN balance_before TYPE NUMERIC(20, 6) USING balance_before::NUMERIC(20, 6),
    ALTER COLUMN balance_after TYPE NUMERIC(20, 6) USING balance_after::NUMERIC(20, 6);
