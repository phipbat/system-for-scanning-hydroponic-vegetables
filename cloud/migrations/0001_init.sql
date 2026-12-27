-- ตาราง PlantoEye บน D1 (SQLite) สร้างจาก prisma/schema.prisma
-- id แบบ BigInt ต้องเป็น INTEGER PRIMARY KEY AUTOINCREMENT
-- (Prisma สร้างเป็น BIGINT PRIMARY KEY ซึ่ง SQLite ไม่รันเลขให้ เพิ่มแถวใหม่จะ error ว่า id เป็น NULL)
CREATE TABLE "camera_analyses" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" BIGINT,
    "camera_id" BIGINT,
    "plant_id" BIGINT,
    "plant_name" TEXT NOT NULL,
    "identified_species" TEXT,
    "health_status" TEXT NOT NULL,
    "ph_value" DECIMAL,
    "ec_value" DECIMAL,
    "plant_height" DECIMAL,
    "canopy_width" DECIMAL,
    "leaf_width" DECIMAL,
    "leaf_count" INTEGER,
    "fresh_weight_with_root" DECIMAL,
    "color_green_dark" DECIMAL,
    "color_green_light" DECIMAL,
    "color_yellow" DECIMAL,
    "color_brown" DECIMAL,
    "leaf_colors" TEXT,
    "diagnosis_summary" TEXT,
    "diagnosis_details" TEXT,
    "recommendation" TEXT,
    "confidence" DECIMAL NOT NULL DEFAULT 0.00,
    "severity" TEXT NOT NULL DEFAULT 'Normal',
    "source" TEXT NOT NULL DEFAULT 'Camera Backend',
    "image_path" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "camera_analyses_camera_id_fkey" FOREIGN KEY ("camera_id") REFERENCES "cameras" ("id") ON DELETE SET NULL ON UPDATE RESTRICT,
    CONSTRAINT "camera_analyses_plant_id_fkey" FOREIGN KEY ("plant_id") REFERENCES "plants" ("id") ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT "camera_analyses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "cameras" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" BIGINT,
    "farm_id" BIGINT,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "ip_address" TEXT,
    "port" INTEGER NOT NULL DEFAULT 554,
    "username" TEXT,
    "password" TEXT,
    "stream_path" TEXT,
    "stream_url" TEXT,
    "connection_type" TEXT NOT NULL DEFAULT 'RTSP',
    "status" TEXT NOT NULL DEFAULT 'active',
    "last_heartbeat" DATETIME,
    "created_at" DATETIME,
    "updated_at" DATETIME,
    "auto_interval_minutes" INTEGER,
    "auto_last_run_at" DATETIME,
    "auto_times" TEXT,
    CONSTRAINT "cameras_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms" ("id") ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT "cameras_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "chat_session_id" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "image_path" TEXT,
    "timestamp" BIGINT NOT NULL,
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "chat_messages_chat_session_id_fkey" FOREIGN KEY ("chat_session_id") REFERENCES "chat_sessions" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "chat_sessions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" BIGINT NOT NULL,
    "plant_id" BIGINT,
    "title" TEXT NOT NULL,
    "last_message" TEXT,
    "timestamp" BIGINT NOT NULL,
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "chat_sessions_plant_id_fkey" FOREIGN KEY ("plant_id") REFERENCES "plants" ("id") ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT "chat_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "failed_jobs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "uuid" TEXT NOT NULL,
    "connection" TEXT NOT NULL,
    "queue" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "exception" TEXT NOT NULL,
    "failed_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "farms" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "farms_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "migrations" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "migration" TEXT NOT NULL,
    "batch" INTEGER NOT NULL
);
CREATE TABLE "notifications" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" BIGINT NOT NULL,
    "camera_analysis_id" BIGINT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "type" TEXT NOT NULL DEFAULT 'alert',
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "password_resets" (
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" DATETIME
);
CREATE TABLE "personal_access_tokens" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tokenable_type" TEXT NOT NULL,
    "tokenable_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "abilities" TEXT,
    "last_used_at" DATETIME,
    "created_at" DATETIME,
    "updated_at" DATETIME
);
CREATE TABLE "plants" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" BIGINT,
    "camera_id" BIGINT,
    "name" TEXT NOT NULL,
    "species" TEXT,
    "variety" TEXT,
    "location" TEXT,
    "system_type" TEXT NOT NULL DEFAULT 'NFT',
    "ph_target" DECIMAL NOT NULL DEFAULT 6.0,
    "ec_target" DECIMAL NOT NULL DEFAULT 1.50,
    "planted_at" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'growing',
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "plants_camera_id_fkey" FOREIGN KEY ("camera_id") REFERENCES "cameras" ("id") ON DELETE SET NULL ON UPDATE RESTRICT,
    CONSTRAINT "plants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE TABLE "settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "value" TEXT,
    "group" TEXT NOT NULL DEFAULT 'system',
    "created_at" DATETIME,
    "updated_at" DATETIME
);
CREATE TABLE "users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "display_name" TEXT,
    "email" TEXT NOT NULL,
    "email_verified_at" DATETIME,
    "password" TEXT NOT NULL,
    "push_token" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "profile_image" TEXT,
    "remember_token" TEXT,
    "created_at" DATETIME,
    "updated_at" DATETIME
);
CREATE TABLE "camera_analysis_images" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "camera_analysis_id" BIGINT NOT NULL,
    "image_path" TEXT NOT NULL,
    "spot" INTEGER NOT NULL DEFAULT 1,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" DATETIME,
    "updated_at" DATETIME,
    CONSTRAINT "camera_analysis_images_camera_analysis_id_fkey" FOREIGN KEY ("camera_analysis_id") REFERENCES "camera_analyses" ("id") ON DELETE CASCADE ON UPDATE RESTRICT
);
CREATE INDEX "camera_analyses_camera_id_foreign" ON "camera_analyses"("camera_id");
CREATE INDEX "camera_analyses_plant_id_foreign" ON "camera_analyses"("plant_id");
CREATE INDEX "camera_analyses_timestamp_index" ON "camera_analyses"("timestamp");
CREATE INDEX "camera_analyses_user_id_foreign" ON "camera_analyses"("user_id");
CREATE INDEX "cameras_farm_id_foreign" ON "cameras"("farm_id");
CREATE INDEX "cameras_user_id_foreign" ON "cameras"("user_id");
CREATE INDEX "chat_messages_chat_session_id_foreign" ON "chat_messages"("chat_session_id");
CREATE INDEX "chat_sessions_user_id_foreign" ON "chat_sessions"("user_id");
CREATE INDEX "chat_sessions_plant_id_foreign" ON "chat_sessions"("plant_id");
CREATE UNIQUE INDEX "failed_jobs_uuid_unique" ON "failed_jobs"("uuid");
CREATE INDEX "farms_user_id_foreign" ON "farms"("user_id");
CREATE INDEX "notifications_user_id_foreign" ON "notifications"("user_id");
CREATE INDEX "password_resets_email_index" ON "password_resets"("email");
CREATE UNIQUE INDEX "personal_access_tokens_token_unique" ON "personal_access_tokens"("token");
CREATE INDEX "personal_access_tokens_tokenable_type_tokenable_id_index" ON "personal_access_tokens"("tokenable_type", "tokenable_id");
CREATE INDEX "plants_user_id_foreign" ON "plants"("user_id");
CREATE INDEX "plants_camera_id_foreign" ON "plants"("camera_id");
CREATE UNIQUE INDEX "settings_key_unique" ON "settings"("key");
CREATE UNIQUE INDEX "users_email_unique" ON "users"("email");
CREATE INDEX "camera_analysis_images_analysis_id_foreign" ON "camera_analysis_images"("camera_analysis_id");
