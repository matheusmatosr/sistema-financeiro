-- Controle de acesso: perfil e aprovação de cadastro
ALTER TABLE users
    ADD COLUMN role              VARCHAR(10) NOT NULL DEFAULT 'USER',
    ADD COLUMN status            VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    ADD COLUMN approved_at       TIMESTAMPTZ,
    ADD COLUMN status_changed_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_users_role CHECK (role IN ('USER', 'ADMIN')),
    ADD CONSTRAINT ck_users_status CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED'));

-- Usuários existentes continuam com acesso
UPDATE users SET status = 'APPROVED', approved_at = created_at, status_changed_at = created_at;

-- O primeiro usuário cadastrado vira o administrador
UPDATE users SET role = 'ADMIN' WHERE id = (SELECT min(id) FROM users);

CREATE INDEX idx_users_status ON users (status);
