-- Sync PostgreSQL serial sequences after data imports that insert explicit ids.
DO $$
DECLARE
    rec RECORD;
    max_id BIGINT;
BEGIN
    FOR rec IN
        SELECT
            table_schema,
            table_name,
            column_name,
            pg_get_serial_sequence(format('%I.%I', table_schema, table_name), column_name) AS sequence_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND column_name = 'id'
          AND column_default LIKE 'nextval(%'
    LOOP
        IF rec.sequence_name IS NULL THEN
            CONTINUE;
        END IF;

        EXECUTE format('SELECT MAX(%I) FROM %I.%I', rec.column_name, rec.table_schema, rec.table_name)
            INTO max_id;

        IF max_id IS NULL THEN
            EXECUTE format('SELECT setval(%L::regclass, 1, false)', rec.sequence_name);
        ELSE
            EXECUTE format('SELECT setval(%L::regclass, %s, true)', rec.sequence_name, max_id);
        END IF;
    END LOOP;
END $$;
