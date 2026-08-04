-- ============================================================================
-- FASE 3 - ARCHITECTURE REDESIGN
-- AI SaaS Professional Database - Complete Domain-Driven Design
-- ============================================================================
-- MySQL 8 Compatible | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Multi-tenant: Organization-based isolation
-- Scalability: Designed for 10M+ messages, 100M+ embeddings
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
START TRANSACTION;

-- ============================================================================
-- DOMAIN: CORE / ORGANIZATIONS
-- ============================================================================

CREATE TABLE organizations (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  display_name VARCHAR(255) DEFAULT NULL,
  logo_s3_key VARCHAR(1024) DEFAULT NULL,
  billing_email VARCHAR(255) DEFAULT NULL,
  technical_email VARCHAR(255) DEFAULT NULL,
  subscription_tier ENUM('free', 'pro', 'team', 'enterprise') NOT NULL DEFAULT 'free',
  subscription_status ENUM('active', 'trialing', 'past_due', 'canceled', 'paused') NOT NULL DEFAULT 'trialing',
  trial_ends_at TIMESTAMP NULL DEFAULT NULL,
  subscription_ends_at TIMESTAMP NULL DEFAULT NULL,
  max_users INT UNSIGNED DEFAULT NULL,
  max_storage_bytes BIGINT UNSIGNED DEFAULT NULL,
  settings_json JSON DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_organizations_slug (slug),
  KEY idx_organizations_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Organizaciones / Tenants';

CREATE TABLE organization_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organization_id INT NOT NULL,
  user_id INT NOT NULL,
  role ENUM('owner', 'admin', 'member', 'viewer', 'billing') NOT NULL DEFAULT 'member',
  permissions_json JSON DEFAULT NULL,
  invited_by_user_id INT DEFAULT NULL,
  invited_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_org_member (organization_id, user_id),
  KEY idx_org_members_user (user_id),
  CONSTRAINT fk_org_members_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
  CONSTRAINT fk_org_members_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE organization_invitations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organization_id INT NOT NULL,
  email VARCHAR(255) NOT NULL,
  invited_by_user_id INT NOT NULL,
  role ENUM('admin', 'member', 'viewer', 'billing') NOT NULL DEFAULT 'member',
  token VARCHAR(64) NOT NULL,
  status ENUM('pending', 'accepted', 'declined', 'expired', 'revoked') NOT NULL DEFAULT 'pending',
  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP NULL DEFAULT NULL,
  revoked_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_org_invitation_token (token),
  KEY idx_org_invitations_org_status (organization_id, status),
  CONSTRAINT fk_org_invitations_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE CASCADE,
  CONSTRAINT fk_org_invitations_invited_by FOREIGN KEY (invited_by_user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DOMAIN: CORE / USERS (Single Responsibility Principle)
-- ============================================================================

DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS access_logs;
DROP TABLE IF EXISTS calls;

CREATE TABLE users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email_verified_at TIMESTAMP NULL DEFAULT NULL,
  firstname VARCHAR(255) NOT NULL,
  lastname VARCHAR(255) NOT NULL,
  avatar_s3_key VARCHAR(1024) DEFAULT NULL,
  timezone VARCHAR(50) DEFAULT 'UTC',
  locale VARCHAR(10) DEFAULT 'es-MX',
  default_organization_id INT DEFAULT NULL,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  last_login_ip VARCHAR(45) DEFAULT NULL,
  status ENUM('active', 'inactive', 'suspended', 'deleted') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_default_organization FOREIGN KEY (default_organization_id) REFERENCES organizations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Identidad y autenticación';

CREATE TABLE user_profiles (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  curp VARCHAR(18) DEFAULT NULL,
  gender ENUM('masculino', 'femenino', 'otro', 'prefiero_no_decir') DEFAULT NULL,
  birthdate DATE DEFAULT NULL,
  address_line1 VARCHAR(255) DEFAULT NULL,
  city VARCHAR(255) DEFAULT NULL,
  state VARCHAR(255) DEFAULT NULL,
  postal_code VARCHAR(10) DEFAULT NULL,
  country VARCHAR(255) DEFAULT 'México',
  mobile_phone VARCHAR(15) DEFAULT NULL,
  occupation VARCHAR(255) DEFAULT NULL,
  company VARCHAR(255) DEFAULT NULL,
  bio TEXT DEFAULT NULL,
  social_links_json JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_profiles_user (user_id),
  CONSTRAINT fk_user_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_preferences (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  theme ENUM('light', 'dark', 'system') NOT NULL DEFAULT 'system',
  font_size ENUM('small', 'medium', 'large') NOT NULL DEFAULT 'medium',
  code_font_family VARCHAR(50) DEFAULT 'JetBrains Mono',
  editor_tab_size TINYINT UNSIGNED DEFAULT 2,
  chat_auto_save TINYINT(1) NOT NULL DEFAULT 1,
  notifications_email TINYINT(1) NOT NULL DEFAULT 1,
  language_model_default VARCHAR(120) DEFAULT NULL,
  code_language_default VARCHAR(50) DEFAULT 'python',
  custom_settings_json JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_preferences_user (user_id),
  CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_security (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  mfa_enabled TINYINT(1) NOT NULL DEFAULT 0,
  mfa_secret VARBINARY(255) DEFAULT NULL,
  mfa_backup_codes_json JSON DEFAULT NULL,
  recovery_email VARCHAR(255) DEFAULT NULL,
  password_changed_at TIMESTAMP NULL DEFAULT NULL,
  failed_login_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_security_user (user_id),
  CONSTRAINT fk_user_security_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_api_keys (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  organization_id INT DEFAULT NULL,
  name VARCHAR(255) NOT NULL,
  key_prefix VARCHAR(16) NOT NULL,
  key_hash VARCHAR(64) NOT NULL,
  permissions_json JSON DEFAULT NULL,
  rate_limit_per_minute INT UNSIGNED DEFAULT 60,
  expires_at TIMESTAMP NULL DEFAULT NULL,
  last_used_at TIMESTAMP NULL DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  revoked_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_user_api_keys_user (user_id),
  KEY idx_user_api_keys_organization (organization_id),
  CONSTRAINT fk_user_api_keys_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_user_api_keys_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_sessions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  session_token_hash VARCHAR(64) NOT NULL,
  refresh_token_hash VARCHAR(64) NOT NULL,
  device_fingerprint VARCHAR(255) DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  expires_at TIMESTAMP NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  revoked_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_user_sessions_user (user_id),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DOMAIN: AUDIT / SECURITY
-- ============================================================================

CREATE TABLE audit_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organization_id INT DEFAULT NULL,
  user_id INT DEFAULT NULL,
  event_type VARCHAR(100) NOT NULL,
  event_category ENUM('auth', 'user', 'project', 'chat', 'file', 'integration', 'billing', 'system') NOT NULL,
  resource_type VARCHAR(50) DEFAULT NULL,
  resource_id BIGINT UNSIGNED DEFAULT NULL,
  action ENUM('create', 'read', 'update', 'delete', 'restore', 'export', 'share', 'revoke') NOT NULL,
  status ENUM('success', 'failure', 'denied') NOT NULL DEFAULT 'success',
  ip_address VARCHAR(45) DEFAULT NULL,
  metadata_json JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_events_organization (organization_id),
  KEY idx_audit_events_user (user_id),
  KEY idx_audit_events_type (event_type),
  KEY idx_audit_events_created (created_at),
  CONSTRAINT fk_audit_events_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE security_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  organization_id INT DEFAULT NULL,
  user_id INT DEFAULT NULL,
  event_type ENUM('failed_login', 'brute_force_detected', 'mfa_bypass_attempt', 'api_key_misuse', 
                   'privilege_escalation', 'suspicious_ip', 'rate_limit_exceeded') NOT NULL,
  severity ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
  ip_address VARCHAR(45) NOT NULL,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  reviewed TINYINT(1) NOT NULL DEFAULT 0,
  reviewed_by_user_id INT DEFAULT NULL,
  resolution_notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_security_events_organization (organization_id),
  KEY idx_security_events_type (event_type),
  KEY idx_security_events_severity (severity),
  KEY idx_security_events_reviewed (reviewed),
  CONSTRAINT fk_security_events_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL,
  CONSTRAINT fk_security_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  organization_id INT DEFAULT NULL,
  login_method ENUM('password', 'oauth_google', 'oauth_github', 'oauth_microsoft', 'magic_link', 'api_key') NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 1,
  failure_reason VARCHAR(100) DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  geo_country VARCHAR(2) DEFAULT NULL,
  geo_city VARCHAR(100) DEFAULT NULL,
  session_id BIGINT UNSIGNED DEFAULT NULL,
  mfa_verified TINYINT(1) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_login_history_user (user_id),
  KEY idx_login_history_organization (organization_id),
  KEY idx_login_history_success (success),
  KEY idx_login_history_created (created_at),
  CONSTRAINT fk_login_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_login_history_organization FOREIGN KEY (organization_id) REFERENCES organizations (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
