-- PostgreSQL schema for Ledgerly Expense Manager
-- Execute with psql or your preferred PostgreSQL client against an empty database.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS expense_categories (
    id uuid PRIMARY KEY,
    owner_object_id varchar(100) NULL, -- NULL means built-in/shared category; otherwise Entra user object ID
    name varchar(80) NOT NULL,
    color varchar(7) NOT NULL DEFAULT '#635bff' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
    is_system boolean NOT NULL DEFAULT false,
    CONSTRAINT uq_expense_categories_owner_name UNIQUE (owner_object_id, name)
);

CREATE TABLE IF NOT EXISTS expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_object_id varchar(100) NOT NULL,
    title varchar(160) NOT NULL CHECK (length(trim(title)) > 0),
    amount numeric(12,2) NOT NULL CHECK (amount > 0),
    expense_date date NOT NULL,
    note varchar(500) NULL,
    category_id uuid NOT NULL REFERENCES expense_categories(id) ON DELETE RESTRICT,
    created_at_utc timestamp with time zone NOT NULL DEFAULT now(),
    updated_at_utc timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_expenses_owner_date ON expenses(owner_object_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS ix_expenses_category_id ON expenses(category_id);
CREATE INDEX IF NOT EXISTS ix_expense_categories_owner ON expense_categories(owner_object_id);

-- Common personal-finance categories, seeded as shared built-ins.
INSERT INTO expense_categories (id, owner_object_id, name, color, is_system) VALUES
('00000000-0000-0000-0000-000000000001', NULL, 'Housing', '#635bff', true),
('00000000-0000-0000-0000-000000000002', NULL, 'Utilities', '#25b7a5', true),
('00000000-0000-0000-0000-000000000003', NULL, 'Groceries', '#ff9d55', true),
('00000000-0000-0000-0000-000000000004', NULL, 'Transportation', '#ed6a8a', true),
('00000000-0000-0000-0000-000000000005', NULL, 'Healthcare', '#4b9cf5', true),
('00000000-0000-0000-0000-000000000006', NULL, 'Dining', '#a786e8', true),
('00000000-0000-0000-0000-000000000007', NULL, 'Entertainment', '#f4c44e', true),
('00000000-0000-0000-0000-000000000008', NULL, 'Shopping', '#79bd75', true),
('00000000-0000-0000-0000-000000000009', NULL, 'Education', '#8c9aaa', true),
('00000000-0000-0000-0000-000000000010', NULL, 'Travel', '#e77da8', true),
('00000000-0000-0000-0000-000000000011', NULL, 'Insurance', '#63a8b7', true),
('00000000-0000-0000-0000-000000000012', NULL, 'Personal Care', '#b58860', true),
('00000000-0000-0000-0000-000000000013', NULL, 'Subscriptions', '#7275bd', true),
('00000000-0000-0000-0000-000000000014', NULL, 'Other', '#9ba0ad', true)
ON CONFLICT (id) DO NOTHING;

COMMIT;
