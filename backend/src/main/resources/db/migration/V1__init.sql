CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(120) NOT NULL,
    email         VARCHAR(180) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uk_users_email UNIQUE (email)
);

CREATE TABLE categories (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name       VARCHAR(60) NOT NULL,
    type       VARCHAR(10) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    color      VARCHAR(7)  NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uk_categories_user_name_type UNIQUE (user_id, name, type)
);

CREATE TABLE import_batches (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    file_name      VARCHAR(255) NOT NULL,
    imported_count INTEGER      NOT NULL DEFAULT 0,
    skipped_count  INTEGER      NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE transactions (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    date            DATE           NOT NULL,
    description     VARCHAR(255)   NOT NULL,
    amount          NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    type            VARCHAR(10)    NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    category_id     BIGINT REFERENCES categories (id),
    source          VARCHAR(10)    NOT NULL CHECK (source IN ('MANUAL', 'IMPORT')),
    external_id     VARCHAR(255),
    fingerprint     VARCHAR(64)    NOT NULL,
    import_batch_id BIGINT REFERENCES import_batches (id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT uk_transactions_user_fingerprint UNIQUE (user_id, fingerprint)
);

CREATE INDEX idx_transactions_user_date ON transactions (user_id, date DESC);
CREATE INDEX idx_transactions_category ON transactions (category_id);

CREATE TABLE category_rules (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    pattern     VARCHAR(255) NOT NULL,
    category_id BIGINT       NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uk_category_rules_user_pattern UNIQUE (user_id, pattern)
);
