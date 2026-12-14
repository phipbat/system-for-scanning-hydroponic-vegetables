-- เก็บรูปหลายใบต่อการวิเคราะห์หนึ่งครั้ง (ถ่ายได้สูงสุด 4 จุดต่อต้น)
-- camera_analyses.image_path ยังเก็บรูปแรกไว้เหมือนเดิม ข้อมูลเก่าจึงอ่านได้ปกติ
CREATE TABLE IF NOT EXISTS `camera_analysis_images` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `camera_analysis_id` bigint(20) unsigned NOT NULL,
  `image_path` varchar(255) NOT NULL,
  `spot` tinyint(3) unsigned NOT NULL DEFAULT 1 COMMENT 'จุดที่ถ่าย 1-4',
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `camera_analysis_images_analysis_id_foreign` (`camera_analysis_id`),
  CONSTRAINT `camera_analysis_images_analysis_id_foreign`
    FOREIGN KEY (`camera_analysis_id`) REFERENCES `camera_analyses` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
