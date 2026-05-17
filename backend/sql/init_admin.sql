-- 管理员表（需在 class_score 库中执行）
CREATE TABLE IF NOT EXISTS admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码(加密)',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 默认管理员 admin/123456（密码为 bcrypt 加密后的 123456）
-- 首次启动时由程序自动插入，或可执行下方语句（需在 Node 中生成 hash 后替换）
-- INSERT INTO admin (username, password) VALUES ('admin', '$2a$10$...');
