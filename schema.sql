-- =====================================================================
-- WEB SOLUSI - Crowdfunding Khusus Mahasiswa
-- Schema lengkap (versi: donatur WAJIB login + leaderboard non-anonim)
--
-- Target  : MySQL 8.0.16+ (butuh CHECK constraint & window function)
-- Engine  : InnoDB, utf8mb4
-- Catatan : - Nominal uang disimpan sebagai BIGINT rupiah penuh (tanpa desimal)
--           - Kolom timestamps mengikuti konvensi Laravel
--           - Untuk project Laravel, tetap buat lewat file migration;
--             SQL ini untuk dokumentasi, review ERD, dan eksperimen cepat
--           - Tabel bawaan Laravel (personal_access_tokens, password_reset_tokens,
--             sessions, jobs, failed_jobs, cache) dibuat otomatis oleh migration
--             bawaan, jadi tidak dimasukkan di sini
-- =====================================================================

CREATE DATABASE IF NOT EXISTS web_solusi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE web_solusi;

SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------------------------
-- (Opsional, hanya untuk DEV) hapus tabel lama supaya script bisa diulang.
-- JANGAN dijalankan di production!
-- ---------------------------------------------------------------------
DROP VIEW  IF EXISTS v_donor_leaderboard;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS disbursements;
DROP TABLE IF EXISTS midtrans_notifications;
DROP TABLE IF EXISTS donations;
DROP TABLE IF EXISTS campaign_updates;
DROP TABLE IF EXISTS campaign_documents;
DROP TABLE IF EXISTS campaigns;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS student_profiles;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- 1. USERS
--    role: donor   = akun donatur biasa
--          student = mahasiswa (bisa bikin kampanye, juga boleh donasi)
--          admin   = pengelola platform
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name              VARCHAR(120) NOT NULL,
  email             VARCHAR(190) NOT NULL,
  email_verified_at TIMESTAMP NULL DEFAULT NULL,
  password          VARCHAR(255) NOT NULL,
  phone             VARCHAR(20) NULL,
  role              ENUM('donor','student','admin') NOT NULL DEFAULT 'donor',
  is_active         TINYINT(1) NOT NULL DEFAULT 1,
  remember_token    VARCHAR(100) NULL,
  created_at        TIMESTAMP NULL DEFAULT NULL,
  updated_at        TIMESTAMP NULL DEFAULT NULL,
  deleted_at        TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_unique (email),
  KEY users_role_index (role)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. STUDENT PROFILES (verifikasi identitas mahasiswa)
--    - ktm_path & selfie_path: simpan di storage PRIVATE
--    - account_number: isi dengan hasil enkripsi (cast 'encrypted' Laravel),
--      makanya panjangnya 255
-- ---------------------------------------------------------------------
CREATE TABLE student_profiles (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id             BIGINT UNSIGNED NOT NULL,
  nim                 VARCHAR(30)  NOT NULL,
  university          VARCHAR(150) NOT NULL,
  faculty             VARCHAR(150) NULL,
  major               VARCHAR(150) NOT NULL,
  entry_year          YEAR NULL,
  campus_email        VARCHAR(190) NULL,

  ktm_path            VARCHAR(255) NOT NULL,
  selfie_path         VARCHAR(255) NOT NULL,

  bank_name           VARCHAR(60)  NULL,
  account_number      VARCHAR(255) NULL,
  account_holder      VARCHAR(120) NULL,

  verification_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  rejection_reason    VARCHAR(500) NULL,
  reviewed_by         BIGINT UNSIGNED NULL,
  reviewed_at         TIMESTAMP NULL DEFAULT NULL,

  created_at          TIMESTAMP NULL DEFAULT NULL,
  updated_at          TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY student_profiles_user_unique (user_id),
  UNIQUE KEY student_profiles_nim_univ_unique (university, nim),
  KEY student_profiles_status_index (verification_status),
  CONSTRAINT fk_sp_user     FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sp_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. CATEGORIES
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(80)  NOT NULL,
  slug        VARCHAR(100) NOT NULL,
  icon        VARCHAR(50)  NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_at  TIMESTAMP NULL DEFAULT NULL,
  updated_at  TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY categories_slug_unique (slug)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. CAMPAIGNS
--    Alur status: draft -> pending_review -> active -> completed | closed
--                                         \-> rejected
--    collected_amount & donors_count = denormalisasi, update HANYA saat
--    donasi berubah ke 'paid' (di dalam DB transaction + lockForUpdate)
-- ---------------------------------------------------------------------
CREATE TABLE campaigns (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id           BIGINT UNSIGNED NOT NULL,            -- mahasiswa pemilik kampanye
  category_id       BIGINT UNSIGNED NOT NULL,
  title             VARCHAR(160) NOT NULL,
  slug              VARCHAR(190) NOT NULL,
  short_description VARCHAR(300) NOT NULL,
  story             MEDIUMTEXT   NOT NULL,
  cover_image       VARCHAR(255) NULL,

  target_amount     BIGINT UNSIGNED NOT NULL,
  collected_amount  BIGINT UNSIGNED NOT NULL DEFAULT 0,
  donors_count      INT UNSIGNED    NOT NULL DEFAULT 0,
  deadline_at       DATETIME NOT NULL,

  status            ENUM('draft','pending_review','active','completed','closed','rejected')
                    NOT NULL DEFAULT 'draft',
  rejection_reason  VARCHAR(500) NULL,
  reviewed_by       BIGINT UNSIGNED NULL,
  reviewed_at       TIMESTAMP NULL DEFAULT NULL,
  published_at      TIMESTAMP NULL DEFAULT NULL,
  is_featured       TINYINT(1) NOT NULL DEFAULT 0,

  created_at        TIMESTAMP NULL DEFAULT NULL,
  updated_at        TIMESTAMP NULL DEFAULT NULL,
  deleted_at        TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY campaigns_slug_unique (slug),
  KEY campaigns_status_published_index (status, published_at),
  KEY campaigns_category_status_index (category_id, status),
  KEY campaigns_user_index (user_id),
  FULLTEXT KEY campaigns_search_fulltext (title, short_description),
  CONSTRAINT chk_campaign_target CHECK (target_amount > 0),
  CONSTRAINT fk_campaign_user     FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE RESTRICT,
  CONSTRAINT fk_campaign_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_campaign_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id)      ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. CAMPAIGN DOCUMENTS (surat dokter, nota, bukti pendukung)
--    file_path: storage PRIVATE, akses lewat endpoint yang dicek policy
-- ---------------------------------------------------------------------
CREATE TABLE campaign_documents (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  campaign_id   BIGINT UNSIGNED NOT NULL,
  type          ENUM('medical','receipt','supporting','other') NOT NULL DEFAULT 'supporting',
  title         VARCHAR(150) NULL,
  file_path     VARCHAR(255) NOT NULL,
  mime_type     VARCHAR(100) NULL,
  file_size     INT UNSIGNED NULL,
  created_at    TIMESTAMP NULL DEFAULT NULL,
  updated_at    TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY campaign_documents_campaign_index (campaign_id),
  CONSTRAINT fk_cdoc_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. CAMPAIGN UPDATES (kabar terbaru dari mahasiswa)
-- ---------------------------------------------------------------------
CREATE TABLE campaign_updates (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  campaign_id   BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(160) NOT NULL,
  content       TEXT NOT NULL,
  image         VARCHAR(255) NULL,
  created_at    TIMESTAMP NULL DEFAULT NULL,
  updated_at    TIMESTAMP NULL DEFAULT NULL,
  deleted_at    TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY campaign_updates_campaign_index (campaign_id, created_at),
  CONSTRAINT fk_cupd_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. DONATIONS
--    - user_id WAJIB (donatur harus login)
--    - is_anonymous = 1 -> di publik tampil "Orang Baik" dan TIDAK ikut
--      leaderboard. Data tetap tersimpan internal (audit, refund, rekonsiliasi)
--    - order_id UNIQUE = kunci idempotensi webhook Midtrans
--    - status 'paid' = hasil pemetaan dari settlement/capture Midtrans
--      (status mentah disimpan di midtrans_transaction_status)
--    - refund sebagian mengurangi amount dan dicatat di refunded_amount;
--      status-nya tetap 'paid'
-- ---------------------------------------------------------------------
CREATE TABLE donations (
  id                          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id                    VARCHAR(64) NOT NULL,
  campaign_id                 BIGINT UNSIGNED NOT NULL,
  user_id                     BIGINT UNSIGNED NOT NULL,

  is_anonymous                TINYINT(1) NOT NULL DEFAULT 0,
  message                     VARCHAR(500) NULL,

  amount                      BIGINT UNSIGNED NOT NULL,
  refunded_amount             BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status                      ENUM('pending','paid','failed','expired','cancelled','refunded')
                              NOT NULL DEFAULT 'pending',

  snap_token                  VARCHAR(255) NULL,
  snap_redirect_url           VARCHAR(500) NULL,
  payment_type                VARCHAR(50)  NULL,
  payment_instruction         JSON         NULL,
  midtrans_transaction_id     VARCHAR(100) NULL,
  midtrans_transaction_status VARCHAR(30)  NULL,
  midtrans_fraud_status       VARCHAR(20)  NULL,

  paid_at                     TIMESTAMP NULL DEFAULT NULL,
  expired_at                  TIMESTAMP NULL DEFAULT NULL,
  created_at                  TIMESTAMP NULL DEFAULT NULL,
  updated_at                  TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY donations_order_id_unique (order_id),
  KEY donations_campaign_status_paid_index (campaign_id, status, paid_at),
  KEY donations_status_created_index (status, created_at),
  KEY donations_status_paid_index (status, paid_at, id),
  KEY donations_user_index (user_id),

  -- index untuk leaderboard (all-time & per periode)
  KEY donations_leaderboard_index (status, is_anonymous, user_id, amount),
  KEY donations_leaderboard_period_index (status, is_anonymous, paid_at, user_id, amount),

  CONSTRAINT chk_donation_amount CHECK (amount > 0 AND amount + refunded_amount >= 1000),
  CONSTRAINT fk_don_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE RESTRICT,
  CONSTRAINT fk_don_user     FOREIGN KEY (user_id)     REFERENCES users(id)     ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. MIDTRANS NOTIFICATIONS (log webhook mentah untuk debug & audit)
-- ---------------------------------------------------------------------
CREATE TABLE midtrans_notifications (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id            VARCHAR(64) NOT NULL,
  transaction_status  VARCHAR(30) NULL,
  status_code         VARCHAR(10) NULL,
  gross_amount        VARCHAR(30) NULL,
  signature_valid     TINYINT(1) NOT NULL DEFAULT 0,
  payload             JSON NOT NULL,
  processed_at        TIMESTAMP NULL DEFAULT NULL,
  created_at          TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY midtrans_notif_order_index (order_id),
  KEY midtrans_notif_created_index (created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 9. DISBURSEMENTS (pencairan dana ke mahasiswa)
--    Rekening disimpan sebagai SNAPSHOT saat pencairan, supaya histori
--    tetap benar walau mahasiswa ganti rekening di profil.
-- ---------------------------------------------------------------------
CREATE TABLE disbursements (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  campaign_id     BIGINT UNSIGNED NOT NULL,
  amount          BIGINT UNSIGNED NOT NULL,
  platform_fee    BIGINT UNSIGNED NOT NULL DEFAULT 0,

  bank_name       VARCHAR(60)  NOT NULL,
  account_number  VARCHAR(255) NOT NULL,
  account_holder  VARCHAR(120) NOT NULL,

  status          ENUM('pending','processed','failed') NOT NULL DEFAULT 'pending',
  proof_path      VARCHAR(255) NULL,
  note            VARCHAR(500) NULL,
  processed_by    BIGINT UNSIGNED NULL,
  processed_at    TIMESTAMP NULL DEFAULT NULL,
  created_at      TIMESTAMP NULL DEFAULT NULL,
  updated_at      TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY disbursements_campaign_index (campaign_id),
  KEY disbursements_status_index (status),
  CONSTRAINT chk_disb_amount CHECK (amount > 0),
  CONSTRAINT fk_disb_campaign FOREIGN KEY (campaign_id)  REFERENCES campaigns(id) ON DELETE RESTRICT,
  CONSTRAINT fk_disb_admin    FOREIGN KEY (processed_by) REFERENCES users(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 10. REPORTS (laporan kampanye mencurigakan)
-- ---------------------------------------------------------------------
CREATE TABLE reports (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  campaign_id     BIGINT UNSIGNED NOT NULL,
  reporter_name   VARCHAR(120) NULL,
  reporter_email  VARCHAR(190) NULL,
  reason          ENUM('fraud','false_info','inappropriate','duplicate','other') NOT NULL,
  detail          TEXT NULL,
  status          ENUM('open','investigating','resolved','dismissed') NOT NULL DEFAULT 'open',
  handled_by      BIGINT UNSIGNED NULL,
  handled_at      TIMESTAMP NULL DEFAULT NULL,
  created_at      TIMESTAMP NULL DEFAULT NULL,
  updated_at      TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY reports_campaign_index (campaign_id),
  KEY reports_status_index (status),
  CONSTRAINT fk_rep_campaign FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_admin    FOREIGN KEY (handled_by)  REFERENCES users(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 11. AUDIT LOGS (jejak perubahan penting: approve, reject, pencairan)
-- ---------------------------------------------------------------------
CREATE TABLE audit_logs (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NULL,
  action          VARCHAR(80)  NOT NULL,              -- contoh: campaign.approved
  auditable_type  VARCHAR(100) NOT NULL,
  auditable_id    BIGINT UNSIGNED NOT NULL,
  old_values      JSON NULL,
  new_values      JSON NULL,
  ip_address      VARCHAR(45)  NULL,
  user_agent      VARCHAR(255) NULL,
  created_at      TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY audit_logs_auditable_index (auditable_type, auditable_id),
  KEY audit_logs_user_index (user_id),
  KEY audit_logs_action_index (action),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 12. VIEW: LEADERBOARD DONATUR (all-time)
--     - hanya donasi 'paid' dan BUKAN anonim
--     - seri nominal? yang lebih dulu mencapai total menang (MIN paid_at)
--     Pemakaian:  SELECT * FROM v_donor_leaderboard WHERE rank_no <= 10;
--     Untuk per-periode / per-kampanye, pakai query langsung (lihat bawah).
-- ---------------------------------------------------------------------
CREATE VIEW v_donor_leaderboard AS
SELECT
  ROW_NUMBER() OVER (ORDER BY SUM(d.amount) DESC, MIN(d.paid_at) ASC) AS rank_no,
  u.id            AS user_id,
  u.name          AS donor_name,
  SUM(d.amount)   AS total_donated,
  COUNT(*)        AS donations_count,
  MAX(d.paid_at)  AS last_donated_at
FROM donations d
JOIN users u ON u.id = d.user_id
WHERE d.status = 'paid'
  AND d.is_anonymous = 0
GROUP BY u.id, u.name;

-- ---------------------------------------------------------------------
-- CONTOH QUERY LEADERBOARD
-- ---------------------------------------------------------------------
-- Top 10 bulan ini:
--   SELECT u.id, u.name, SUM(d.amount) AS total, COUNT(*) AS cnt
--   FROM donations d JOIN users u ON u.id = d.user_id
--   WHERE d.status = 'paid' AND d.is_anonymous = 0
--     AND d.paid_at >= '2026-12-01' AND d.paid_at < '2027-01-01'
--   GROUP BY u.id, u.name
--   ORDER BY total DESC, MIN(d.paid_at) ASC
--   LIMIT 10;
--
-- Top 10 per kampanye: tambahkan  AND d.campaign_id = ?

-- ---------------------------------------------------------------------
-- (OPSIONAL, nanti kalau leaderboard mulai lambat)
-- Tabel agregat leaderboard. Update HANYA saat donasi -> 'paid' dan
-- is_anonymous = 0, di dalam transaction yang sama dengan campaigns.collected_amount.
-- Kalau donasi di-refund, kurangi lagi.
-- ---------------------------------------------------------------------
-- CREATE TABLE donor_stats (
--   user_id          BIGINT UNSIGNED NOT NULL,
--   total_donated    BIGINT UNSIGNED NOT NULL DEFAULT 0,
--   donations_count  INT UNSIGNED    NOT NULL DEFAULT 0,
--   first_donated_at TIMESTAMP NULL,
--   last_donated_at  TIMESTAMP NULL,
--   updated_at       TIMESTAMP NULL,
--   PRIMARY KEY (user_id),
--   KEY donor_stats_total_index (total_donated),
--   CONSTRAINT fk_ds_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
-- ) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- SEED: kategori awal
-- (akun admin sebaiknya dibuat lewat Laravel seeder supaya password di-hash)
-- ---------------------------------------------------------------------
INSERT INTO categories (name, slug, icon, created_at, updated_at) VALUES
  ('Makanan & Kebutuhan Harian', 'makanan-kebutuhan-harian', 'utensils',       NOW(), NOW()),
  ('Kesehatan & Pengobatan',     'kesehatan-pengobatan',     'heart-pulse',    NOW(), NOW()),
  ('Darurat & Bencana',          'darurat-bencana',          'siren',          NOW(), NOW()),
  ('Biaya Kuliah & Pendidikan',  'biaya-kuliah-pendidikan',  'graduation-cap', NOW(), NOW()),
  ('Tempat Tinggal',             'tempat-tinggal',           'home',           NOW(), NOW()),
  ('Lainnya',                    'lainnya',                  'ellipsis',       NOW(), NOW());