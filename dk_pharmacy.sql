-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 02, 2027 at 07:40 AM
-- Server version: 10.11.16-MariaDB
-- PHP Version: 8.3.36

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `dk_pharmacy`
--

-- --------------------------------------------------------

--
-- Table structure for table `accounts`
--

CREATE TABLE `accounts` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `type` varchar(10) NOT NULL,
  `branch_id` bigint(20) UNSIGNED DEFAULT NULL,
  `bank_name` varchar(100) DEFAULT NULL,
  `account_no` varchar(40) DEFAULT NULL,
  `opening_balance` decimal(14,2) NOT NULL DEFAULT 0.00,
  `balance` decimal(14,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `account_transactions`
--

CREATE TABLE `account_transactions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `account_id` bigint(20) UNSIGNED NOT NULL,
  `txn_date` date NOT NULL,
  `type` varchar(20) NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `balance_after` decimal(14,2) NOT NULL,
  `branch_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ref_type` varchar(20) DEFAULT NULL,
  `ref_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ref_no` varchar(40) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attendances`
--

CREATE TABLE `attendances` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `employee_id` bigint(20) UNSIGNED NOT NULL,
  `att_date` date NOT NULL,
  `status` varchar(12) NOT NULL,
  `in_time` time DEFAULT NULL,
  `out_time` time DEFAULT NULL,
  `ot_hours` decimal(4,1) NOT NULL DEFAULT 0.0,
  `notes` varchar(150) DEFAULT NULL,
  `marked_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `branches`
--

CREATE TABLE `branches` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `code` varchar(255) NOT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `type` varchar(15) NOT NULL DEFAULT 'branch',
  `warehouse_id` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `branches`
--

INSERT INTO `branches` (`id`, `name`, `code`, `phone`, `address`, `is_active`, `created_at`, `updated_at`, `type`, `warehouse_id`) VALUES
(1, 'Piliyandala', 'MAIN', '0772947665', 'asdadsad', 1, '2026-11-26 01:37:45', '2026-11-27 05:29:49', 'branch', 2),
(2, 'Maharagama', 'MHG', '0713766312', 'aadadsadsad', 0, '2026-11-27 05:29:03', '2026-11-30 23:32:43', 'warehouse', NULL),
(3, 'MAHARAGAMA', 'MHGW', '0766260628', NULL, 1, '2026-11-30 23:18:25', '2026-11-30 23:18:25', 'warehouse', NULL),
(4, 'BANDARAGAMA (Show Room)', 'BGS', NULL, NULL, 1, '2026-11-30 23:31:32', '2026-11-30 23:32:23', 'branch', 3);

-- --------------------------------------------------------

--
-- Table structure for table `branch_notifications`
--

CREATE TABLE `branch_notifications` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `type` varchar(40) NOT NULL,
  `title` varchar(150) NOT NULL,
  `body` varchar(500) DEFAULT NULL,
  `url` varchar(150) DEFAULT NULL,
  `permission` varchar(80) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `branch_notifications`
--

INSERT INTO `branch_notifications` (`id`, `branch_id`, `type`, `title`, `body`, `url`, `permission`, `created_by`, `created_at`, `updated_at`) VALUES
(1, 2, 'stock_request', 'Stock request REQ-000001 from Piliyandala', '1 × Amoxicillin 500mg 500mg', '/requests', 'inventory.request.handle', 1, '2026-11-28 10:10:38', '2026-11-28 10:10:38'),
(2, 1, 'stock_request_sent', 'Maharagama sent stock for REQ-000001', 'TGN-000002 ලැබුණාම Inventory → Stock Transfers (Incoming) එකෙන් Accept කරන්න.', '/warehouses/tgn', 'inventory.tgn.accept', 1, '2026-11-28 10:11:33', '2026-11-28 10:11:33'),
(3, 2, 'transfer_accepted', 'Piliyandala accepted TGN-000002', NULL, '/warehouses/tgn', 'inventory.tgn.view', 1, '2026-11-28 10:12:22', '2026-11-28 10:12:22'),
(4, 4, 'tgn_incoming', 'TGN TGN-000003 from MAHARAGAMA', '500 × Metformin 500mg', '/warehouses/tgn', 'inventory.tgn.accept', 1, '2026-11-30 23:34:20', '2026-11-30 23:34:20'),
(5, 3, 'tgn_accepted', 'BANDARAGAMA (Show Room) accepted TGN-000003', NULL, '/warehouses/tgn', 'inventory.tgn.view', 1, '2026-11-30 23:34:51', '2026-11-30 23:34:51'),
(6, 4, 'stock_request', 'Stock request REQ-000002 from Piliyandala', '1 × Metformin 500mg', '/requests', 'inventory.request.handle', 1, '2026-12-05 04:59:59', '2026-12-05 04:59:59'),
(7, 1, 'stock_request_sent', 'BANDARAGAMA (Show Room) sent stock for REQ-000002', 'ITR-000004 ලැබුණාම Inventory → Item Transfers (Incoming) එකෙන් Accept කරන්න.', '/item-transfers', 'inventory.itemtransfer.accept', 1, '2026-12-05 05:00:48', '2026-12-05 05:00:48'),
(8, 4, 'item_transfer_accepted', 'Piliyandala accepted ITR-000004', NULL, '/item-transfers', 'inventory.itemtransfer.view', 1, '2026-12-05 05:31:19', '2026-12-05 05:31:19');

-- --------------------------------------------------------

--
-- Table structure for table `branch_notification_reads`
--

CREATE TABLE `branch_notification_reads` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `notification_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `read_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `branch_notification_reads`
--

INSERT INTO `branch_notification_reads` (`id`, `notification_id`, `user_id`, `read_at`) VALUES
(1, 1, 1, '2026-11-28 10:11:00'),
(2, 2, 1, '2026-11-28 10:11:54'),
(3, 3, 1, '2026-11-28 10:20:04'),
(4, 4, 1, '2026-11-30 23:34:37'),
(5, 5, 1, '2026-11-30 23:39:11'),
(6, 6, 1, '2026-12-05 05:00:25'),
(8, 7, 1, '2026-12-05 05:29:11');

-- --------------------------------------------------------

--
-- Table structure for table `branch_user`
--

CREATE TABLE `branch_user` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `branch_user`
--

INSERT INTO `branch_user` (`id`, `branch_id`, `user_id`) VALUES
(1, 1, 1),
(3, 1, 3),
(2, 2, 1),
(4, 3, 1),
(5, 4, 1);

-- --------------------------------------------------------

--
-- Table structure for table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cache`
--

INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('laravel-cache-5c785c036466adea360111aa28563bfd556b5fba', 'i:1;', 1798516738),
('laravel-cache-5c785c036466adea360111aa28563bfd556b5fba:timer', 'i:1798516738;', 1798516738),
('laravel-cache-spatie.permission.cache', 'a:3:{s:5:\"alias\";a:4:{s:1:\"a\";s:2:\"id\";s:1:\"b\";s:4:\"name\";s:1:\"c\";s:10:\"guard_name\";s:1:\"r\";s:5:\"roles\";}s:11:\"permissions\";a:97:{i:0;a:4:{s:1:\"a\";i:1;s:1:\"b\";s:19:\"dashboard.view.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:1;a:4:{s:1:\"a\";i:2;s:1:\"b\";s:21:\"dashboard.view.profit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:2;a:4:{s:1:\"a\";i:3;s:1:\"b\";s:15:\"pos.sale.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:3;a:4:{s:1:\"a\";i:4;s:1:\"b\";s:13:\"pos.sale.hold\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:4;a:4:{s:1:\"a\";i:5;s:1:\"b\";s:17:\"pos.sale.discount\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:5;a:4:{s:1:\"a\";i:6;s:1:\"b\";s:19:\"pos.sale.price_edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:6;a:4:{s:1:\"a\";i:7;s:1:\"b\";s:15:\"pos.sale.refund\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:7;a:4:{s:1:\"a\";i:8;s:1:\"b\";s:13:\"pos.sale.void\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:8;a:4:{s:1:\"a\";i:9;s:1:\"b\";s:23:\"pos.prescription.upload\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:9;a:4:{s:1:\"a\";i:10;s:1:\"b\";s:23:\"pos.prescription.verify\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:10;a:4:{s:1:\"a\";i:11;s:1:\"b\";s:21:\"pos.prescription.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:11;a:4:{s:1:\"a\";i:12;s:1:\"b\";s:21:\"products.product.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:12;a:4:{s:1:\"a\";i:13;s:1:\"b\";s:23:\"products.product.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:13;a:4:{s:1:\"a\";i:14;s:1:\"b\";s:21:\"products.product.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:14;a:4:{s:1:\"a\";i:15;s:1:\"b\";s:23:\"products.product.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:15;a:4:{s:1:\"a\";i:16;s:1:\"b\";s:27:\"products.product.price_edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:16;a:4:{s:1:\"a\";i:17;s:1:\"b\";s:23:\"products.product.import\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:17;a:4:{s:1:\"a\";i:18;s:1:\"b\";s:22:\"products.category.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:18;a:4:{s:1:\"a\";i:19;s:1:\"b\";s:24:\"products.category.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:19;a:4:{s:1:\"a\";i:20;s:1:\"b\";s:22:\"products.category.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:20;a:4:{s:1:\"a\";i:21;s:1:\"b\";s:24:\"products.category.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:21;a:4:{s:1:\"a\";i:22;s:1:\"b\";s:23:\"purchases.purchase.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:22;a:4:{s:1:\"a\";i:23;s:1:\"b\";s:25:\"purchases.purchase.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:23;a:4:{s:1:\"a\";i:24;s:1:\"b\";s:23:\"purchases.purchase.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:24;a:4:{s:1:\"a\";i:25;s:1:\"b\";s:26:\"purchases.purchase.approve\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:25;a:4:{s:1:\"a\";i:26;s:1:\"b\";s:25:\"purchases.purchase.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:26;a:4:{s:1:\"a\";i:27;s:1:\"b\";s:20:\"inventory.stock.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:27;a:4:{s:1:\"a\";i:28;s:1:\"b\";s:22:\"inventory.stock.adjust\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:28;a:4:{s:1:\"a\";i:29;s:1:\"b\";s:24:\"inventory.stock.transfer\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:29;a:4:{s:1:\"a\";i:30;s:1:\"b\";s:23:\"customers.customer.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:30;a:4:{s:1:\"a\";i:31;s:1:\"b\";s:25:\"customers.customer.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:31;a:4:{s:1:\"a\";i:32;s:1:\"b\";s:23:\"customers.customer.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:32;a:4:{s:1:\"a\";i:33;s:1:\"b\";s:25:\"customers.customer.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:33;a:4:{s:1:\"a\";i:34;s:1:\"b\";s:23:\"suppliers.supplier.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:34;a:4:{s:1:\"a\";i:35;s:1:\"b\";s:25:\"suppliers.supplier.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:35;a:4:{s:1:\"a\";i:36;s:1:\"b\";s:23:\"suppliers.supplier.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:36;a:4:{s:1:\"a\";i:37;s:1:\"b\";s:25:\"suppliers.supplier.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:37;a:4:{s:1:\"a\";i:38;s:1:\"b\";s:21:\"accounts.account.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:38;a:4:{s:1:\"a\";i:39;s:1:\"b\";s:23:\"accounts.account.manage\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:39;a:4:{s:1:\"a\";i:40;s:1:\"b\";s:21:\"accounts.expense.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:40;a:4:{s:1:\"a\";i:41;s:1:\"b\";s:23:\"accounts.expense.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:41;a:4:{s:1:\"a\";i:42;s:1:\"b\";s:23:\"accounts.expense.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:42;a:4:{s:1:\"a\";i:43;s:1:\"b\";s:13:\"hr.staff.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:43;a:4:{s:1:\"a\";i:44;s:1:\"b\";s:15:\"hr.staff.manage\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:44;a:4:{s:1:\"a\";i:45;s:1:\"b\";s:20:\"reports.report.sales\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:45;a:4:{s:1:\"a\";i:46;s:1:\"b\";s:21:\"reports.report.profit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:46;a:4:{s:1:\"a\";i:47;s:1:\"b\";s:20:\"reports.report.stock\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:47;a:4:{s:1:\"a\";i:48;s:1:\"b\";s:21:\"reports.report.expiry\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:48;a:4:{s:1:\"a\";i:49;s:1:\"b\";s:21:\"reports.report.export\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:49;a:4:{s:1:\"a\";i:50;s:1:\"b\";s:19:\"settings.users.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:50;a:4:{s:1:\"a\";i:51;s:1:\"b\";s:21:\"settings.users.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:51;a:4:{s:1:\"a\";i:52;s:1:\"b\";s:19:\"settings.users.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:52;a:4:{s:1:\"a\";i:53;s:1:\"b\";s:21:\"settings.users.delete\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:53;a:4:{s:1:\"a\";i:54;s:1:\"b\";s:19:\"settings.roles.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}i:54;a:4:{s:1:\"a\";i:55;s:1:\"b\";s:21:\"settings.roles.manage\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}i:55;a:4:{s:1:\"a\";i:56;s:1:\"b\";s:21:\"settings.general.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:56;a:4:{s:1:\"a\";i:57;s:1:\"b\";s:21:\"settings.general.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:57;a:4:{s:1:\"a\";i:58;s:1:\"b\";s:19:\"settings.backup.run\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:58;a:4:{s:1:\"a\";i:59;s:1:\"b\";s:23:\"inventory.location.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:59;a:4:{s:1:\"a\";i:60;s:1:\"b\";s:25:\"inventory.location.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:60;a:4:{s:1:\"a\";i:61;s:1:\"b\";s:23:\"inventory.location.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:61;a:4:{s:1:\"a\";i:62;s:1:\"b\";s:18:\"inventory.tgn.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:62;a:4:{s:1:\"a\";i:63;s:1:\"b\";s:20:\"inventory.tgn.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:63;a:4:{s:1:\"a\";i:64;s:1:\"b\";s:20:\"inventory.tgn.accept\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:64;a:4:{s:1:\"a\";i:65;s:1:\"b\";s:20:\"inventory.tgn.cancel\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:65;a:4:{s:1:\"a\";i:66;s:1:\"b\";s:13:\"pos.sale.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:66;a:4:{s:1:\"a\";i:67;s:1:\"b\";s:22:\"inventory.request.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:67;a:4:{s:1:\"a\";i:68;s:1:\"b\";s:24:\"inventory.request.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:68;a:4:{s:1:\"a\";i:69;s:1:\"b\";s:24:\"inventory.request.handle\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:69;a:4:{s:1:\"a\";i:70;s:1:\"b\";s:24:\"inventory.request.cancel\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:70;a:4:{s:1:\"a\";i:71;s:1:\"b\";s:27:\"inventory.itemtransfer.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:71;a:4:{s:1:\"a\";i:72;s:1:\"b\";s:29:\"inventory.itemtransfer.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:72;a:4:{s:1:\"a\";i:73;s:1:\"b\";s:29:\"inventory.itemtransfer.accept\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:73;a:4:{s:1:\"a\";i:74;s:1:\"b\";s:29:\"inventory.itemtransfer.cancel\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:74;a:4:{s:1:\"a\";i:75;s:1:\"b\";s:25:\"inventory.adjustment.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:75;a:4:{s:1:\"a\";i:76;s:1:\"b\";s:27:\"inventory.adjustment.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:76;a:4:{s:1:\"a\";i:77;s:1:\"b\";s:25:\"customers.payment.receive\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:77;a:4:{s:1:\"a\";i:78;s:1:\"b\";s:21:\"customers.credit.sell\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:78;a:4:{s:1:\"a\";i:79;s:1:\"b\";s:21:\"settings.company.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:79;a:4:{s:1:\"a\";i:80;s:1:\"b\";s:21:\"settings.company.edit\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:80;a:4:{s:1:\"a\";i:81;s:1:\"b\";s:23:\"distribution.order.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:81;a:4:{s:1:\"a\";i:82;s:1:\"b\";s:25:\"distribution.order.create\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:82;a:4:{s:1:\"a\";i:83;s:1:\"b\";s:27:\"distribution.order.dispatch\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:83;a:4:{s:1:\"a\";i:84;s:1:\"b\";s:26:\"distribution.order.deliver\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:84;a:4:{s:1:\"a\";i:85;s:1:\"b\";s:25:\"distribution.order.cancel\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:85;a:4:{s:1:\"a\";i:86;s:1:\"b\";s:26:\"distribution.master.manage\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:7;}}i:86;a:4:{s:1:\"a\";i:87;s:1:\"b\";s:21:\"accounts.payable.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:87;a:4:{s:1:\"a\";i:88;s:1:\"b\";s:20:\"accounts.payable.pay\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:88;a:4:{s:1:\"a\";i:89;s:1:\"b\";s:20:\"accounts.dayend.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:89;a:4:{s:1:\"a\";i:90;s:1:\"b\";s:21:\"accounts.dayend.close\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:90;a:4:{s:1:\"a\";i:91;s:1:\"b\";s:18:\"hr.attendance.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:91;a:4:{s:1:\"a\";i:92;s:1:\"b\";s:18:\"hr.attendance.mark\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:92;a:4:{s:1:\"a\";i:93;s:1:\"b\";s:15:\"hr.advance.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:2:{i:0;i:1;i:1;i:7;}}i:93;a:4:{s:1:\"a\";i:94;s:1:\"b\";s:17:\"hr.advance.manage\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}i:94;a:4:{s:1:\"a\";i:95;s:1:\"b\";s:15:\"hr.payroll.view\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}i:95;a:4:{s:1:\"a\";i:96;s:1:\"b\";s:18:\"hr.payroll.prepare\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}i:96;a:4:{s:1:\"a\";i:97;s:1:\"b\";s:14:\"hr.payroll.pay\";s:1:\"c\";s:3:\"web\";s:1:\"r\";a:1:{i:0;i:1;}}}s:5:\"roles\";a:2:{i:0;a:3:{s:1:\"a\";i:1;s:1:\"b\";s:5:\"Admin\";s:1:\"c\";s:3:\"web\";}i:1;a:3:{s:1:\"a\";i:7;s:1:\"b\";s:7:\"Manager\";s:1:\"c\";s:3:\"web\";}}}', 1798950087);

-- --------------------------------------------------------

--
-- Table structure for table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` bigint(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `companies`
--

CREATE TABLE `companies` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `contact_no` varchar(30) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `companies`
--

INSERT INTO `companies` (`id`, `name`, `contact_no`, `email`, `address`, `created_at`, `updated_at`) VALUES
(1, 'SS Pharmacy', '0772947665', 'sspharmacy@gmail.com', 'No, 41/3, Lake Road, Maharagama', '2026-12-28 04:55:43', '2026-12-28 06:27:20');

-- --------------------------------------------------------

--
-- Table structure for table `company_locations`
--

CREATE TABLE `company_locations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `company_profile_id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `company_profiles`
--

CREATE TABLE `company_profiles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `contact` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(20) NOT NULL,
  `name` varchar(150) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `nic` varchar(20) DEFAULT NULL,
  `birthday` date DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `credit_allowed` tinyint(1) NOT NULL DEFAULT 0,
  `credit_limit` decimal(14,2) NOT NULL DEFAULT 0.00,
  `credit_days` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `balance` decimal(14,2) NOT NULL DEFAULT 0.00,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customer_ledger`
--

CREATE TABLE `customer_ledger` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `type` varchar(20) NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `balance_after` decimal(14,2) NOT NULL,
  `ref_type` varchar(20) DEFAULT NULL,
  `ref_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ref_no` varchar(40) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `customer_payments`
--

CREATE TABLE `customer_payments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `receipt_no` varchar(30) NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `amount` decimal(14,2) NOT NULL,
  `method` varchar(10) NOT NULL,
  `reference` varchar(60) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `day_ends`
--

CREATE TABLE `day_ends` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `close_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `closed_by` bigint(20) UNSIGNED DEFAULT NULL,
  `business_date` date NOT NULL,
  `period_from` timestamp NOT NULL,
  `period_to` timestamp NOT NULL,
  `cash_sales` decimal(14,2) NOT NULL DEFAULT 0.00,
  `card_sales` decimal(14,2) NOT NULL DEFAULT 0.00,
  `bank_sales` decimal(14,2) NOT NULL DEFAULT 0.00,
  `other_sales` decimal(14,2) NOT NULL DEFAULT 0.00,
  `credit_sales` decimal(14,2) NOT NULL DEFAULT 0.00,
  `void_cash` decimal(14,2) NOT NULL DEFAULT 0.00,
  `void_other` decimal(14,2) NOT NULL DEFAULT 0.00,
  `cash_refunds` decimal(14,2) NOT NULL DEFAULT 0.00,
  `other_refunds` decimal(14,2) NOT NULL DEFAULT 0.00,
  `customer_cash` decimal(14,2) NOT NULL DEFAULT 0.00,
  `customer_other` decimal(14,2) NOT NULL DEFAULT 0.00,
  `expected_cash` decimal(14,2) NOT NULL DEFAULT 0.00,
  `bank_net` decimal(14,2) NOT NULL DEFAULT 0.00,
  `cash_balance_before` decimal(14,2) NOT NULL DEFAULT 0.00,
  `counted_cash` decimal(14,2) NOT NULL DEFAULT 0.00,
  `variance` decimal(14,2) NOT NULL DEFAULT 0.00,
  `cash_account_id` bigint(20) UNSIGNED NOT NULL,
  `bank_account_id` bigint(20) UNSIGNED DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `dist_dispatch_items`
--

CREATE TABLE `dist_dispatch_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `dist_order_id` bigint(20) UNSIGNED NOT NULL,
  `dist_order_item_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date DEFAULT NULL,
  `qty` int(11) NOT NULL,
  `cost_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `dist_orders`
--

CREATE TABLE `dist_orders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `order_no` varchar(30) NOT NULL,
  `invoice_no` varchar(30) DEFAULT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `customer_id` bigint(20) UNSIGNED NOT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `status` varchar(12) NOT NULL DEFAULT 'pending',
  `payment_type` varchar(10) NOT NULL DEFAULT 'credit',
  `route_id` bigint(20) UNSIGNED DEFAULT NULL,
  `vehicle_id` bigint(20) UNSIGNED DEFAULT NULL,
  `driver_name` varchar(100) DEFAULT NULL,
  `delivery_date` date DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `subtotal` decimal(14,2) NOT NULL DEFAULT 0.00,
  `discount_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `dispatched_at` timestamp NULL DEFAULT NULL,
  `dispatched_by` bigint(20) UNSIGNED DEFAULT NULL,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `delivered_by` bigint(20) UNSIGNED DEFAULT NULL,
  `receiver_name` varchar(100) DEFAULT NULL,
  `collected_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `cancel_reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `dist_order_items`
--

CREATE TABLE `dist_order_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `dist_order_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `dosage_form` varchar(50) DEFAULT NULL,
  `qty` int(11) NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `disc_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(14,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `dist_routes`
--

CREATE TABLE `dist_routes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `dist_vehicles`
--

CREATE TABLE `dist_vehicles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `reg_no` varchar(30) NOT NULL,
  `driver_name` varchar(100) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `employees`
--

CREATE TABLE `employees` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(20) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `name` varchar(150) NOT NULL,
  `nic` varchar(20) DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `designation` varchar(80) DEFAULT NULL,
  `joined_on` date DEFAULT NULL,
  `resigned_on` date DEFAULT NULL,
  `basic_salary` decimal(12,2) NOT NULL DEFAULT 0.00,
  `fixed_allowance` decimal(12,2) NOT NULL DEFAULT 0.00,
  `ot_rate` decimal(10,2) DEFAULT NULL,
  `epf_applicable` tinyint(1) NOT NULL DEFAULT 1,
  `epf_no` varchar(30) DEFAULT NULL,
  `bank_name` varchar(100) DEFAULT NULL,
  `bank_branch` varchar(100) DEFAULT NULL,
  `account_no` varchar(40) DEFAULT NULL,
  `emergency_name` varchar(100) DEFAULT NULL,
  `emergency_phone` varchar(30) DEFAULT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `expenses`
--

CREATE TABLE `expenses` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `exp_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `category_id` bigint(20) UNSIGNED NOT NULL,
  `expense_date` date NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `account_id` bigint(20) UNSIGNED NOT NULL,
  `payee` varchar(120) DEFAULT NULL,
  `reference` varchar(60) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `expense_categories`
--

CREATE TABLE `expense_categories` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(80) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `expense_categories`
--

INSERT INTO `expense_categories` (`id`, `name`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'Rent', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(2, 'Electricity', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(3, 'Water', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(4, 'Salaries & Wages', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(5, 'Transport', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(6, 'Telephone / Internet', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(7, 'Repairs & Maintenance', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(8, 'Marketing', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(9, 'Bank Charges', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49'),
(10, 'Other', 1, '2026-12-30 03:06:49', '2026-12-30 03:06:49');

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) NOT NULL,
  `connection` varchar(255) NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `held_sales`
--

CREATE TABLE `held_sales` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `terminal_id` bigint(20) UNSIGNED DEFAULT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `inventory_tables`
--

CREATE TABLE `inventory_tables` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` smallint(5) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_11_23_072634_create_personal_access_tokens_table', 1),
(5, '2026_11_23_072700_create_permission_tables', 1),
(6, '2026_11_23_075936_create_branches_table', 1),
(7, '2026_11_23_080324_add_fields_to_users_table', 1),
(8, '2026_11_23_080336_create_branch_user_table', 1),
(9, '2026_11_25_075212_create_categories_table', 1),
(10, '2026_11_25_075221_create_products_table', 1),
(11, '2026_11_26_034009_create_inventory_tables', 1),
(12, '2026_11_26_105231_add_strengths_and_payment_terms', 2),
(13, '2026_11_27_041601_add_location_types_and_tgn_tables', 3),
(14, '2026_11_27_092716_add_username_to_users_table', 4),
(15, '2026_11_28_032755_create_sales_tables', 5),
(16, '2026_11_28_095608_add_kind_to_transfer_notes', 6),
(17, '2026_11_28_100013_create_stock_request_tables', 7),
(18, '2026_11_30_033638_normalize_transfer_kinds', 8),
(19, '2026_12_01_032130_create_pos_terminals', 9),
(20, '2026_12_02_035225_create_pos_drafts', 10),
(21, '2026_12_05_054528_create_pos_extras', 11),
(22, '2026_12_09_041249_create_support_tables', 12),
(23, '2026_12_10_035353_create_support_tickets', 13),
(24, '2026_12_28_044222_create_stock_adjustments', 14),
(25, '2026_12_28_083541_create_customers_module', 15),
(26, '2026_12_28_094507_support_chat_setup', 16),
(27, '2026_12_29_035958_create_distribution_module', 17),
(28, '2026_12_30_083408_create_accounts_module', 18),
(29, '2027_01_02_035621_create_hr_module', 19);

-- --------------------------------------------------------

--
-- Table structure for table `model_has_permissions`
--

CREATE TABLE `model_has_permissions` (
  `permission_id` bigint(20) UNSIGNED NOT NULL,
  `model_type` varchar(255) NOT NULL,
  `model_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `model_has_roles`
--

CREATE TABLE `model_has_roles` (
  `role_id` bigint(20) UNSIGNED NOT NULL,
  `model_type` varchar(255) NOT NULL,
  `model_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `model_has_roles`
--

INSERT INTO `model_has_roles` (`role_id`, `model_type`, `model_id`) VALUES
(1, 'App\\Models\\User', 1),
(1, 'App\\Models\\User', 2),
(7, 'App\\Models\\User', 3);

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payroll_lines`
--

CREATE TABLE `payroll_lines` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `payroll_run_id` bigint(20) UNSIGNED NOT NULL,
  `employee_id` bigint(20) UNSIGNED NOT NULL,
  `emp_code` varchar(20) NOT NULL,
  `emp_name` varchar(150) NOT NULL,
  `designation` varchar(80) DEFAULT NULL,
  `epf_no` varchar(30) DEFAULT NULL,
  `epf_applicable` tinyint(1) NOT NULL DEFAULT 1,
  `basic` decimal(12,2) NOT NULL,
  `allowance` decimal(12,2) NOT NULL DEFAULT 0.00,
  `ot_rate` decimal(10,2) NOT NULL DEFAULT 0.00,
  `ot_hours` decimal(6,1) NOT NULL DEFAULT 0.0,
  `ot_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `extra_allowance` decimal(12,2) NOT NULL DEFAULT 0.00,
  `no_pay_days` decimal(4,1) NOT NULL DEFAULT 0.0,
  `no_pay_deduction` decimal(12,2) NOT NULL DEFAULT 0.00,
  `gross` decimal(12,2) NOT NULL DEFAULT 0.00,
  `epf_base` decimal(12,2) NOT NULL DEFAULT 0.00,
  `epf_employee` decimal(12,2) NOT NULL DEFAULT 0.00,
  `epf_employer` decimal(12,2) NOT NULL DEFAULT 0.00,
  `etf` decimal(12,2) NOT NULL DEFAULT 0.00,
  `advance_deduction` decimal(12,2) NOT NULL DEFAULT 0.00,
  `advance_details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`advance_details`)),
  `other_deductions` decimal(12,2) NOT NULL DEFAULT 0.00,
  `net` decimal(12,2) NOT NULL DEFAULT 0.00,
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payroll_runs`
--

CREATE TABLE `payroll_runs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `run_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `month` varchar(7) NOT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'draft',
  `gross_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `epf_employee_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `epf_employer_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `etf_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `advance_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `other_deductions_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `net_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `finalized_at` timestamp NULL DEFAULT NULL,
  `finalized_by` bigint(20) UNSIGNED DEFAULT NULL,
  `paid_at` timestamp NULL DEFAULT NULL,
  `paid_by` bigint(20) UNSIGNED DEFAULT NULL,
  `pay_account_id` bigint(20) UNSIGNED DEFAULT NULL,
  `pay_date` date DEFAULT NULL,
  `remitted_at` timestamp NULL DEFAULT NULL,
  `remit_account_id` bigint(20) UNSIGNED DEFAULT NULL,
  `remit_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `guard_name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `guard_name`, `created_at`, `updated_at`) VALUES
(1, 'dashboard.view.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(2, 'dashboard.view.profit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(3, 'pos.sale.create', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(4, 'pos.sale.hold', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(5, 'pos.sale.discount', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(6, 'pos.sale.price_edit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(7, 'pos.sale.refund', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(8, 'pos.sale.void', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(9, 'pos.prescription.upload', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(10, 'pos.prescription.verify', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(11, 'pos.prescription.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(12, 'products.product.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(13, 'products.product.create', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(14, 'products.product.edit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(15, 'products.product.delete', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(16, 'products.product.price_edit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(17, 'products.product.import', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(18, 'products.category.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(19, 'products.category.create', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(20, 'products.category.edit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(21, 'products.category.delete', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(22, 'purchases.purchase.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(23, 'purchases.purchase.create', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(24, 'purchases.purchase.edit', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(25, 'purchases.purchase.approve', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(26, 'purchases.purchase.delete', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(27, 'inventory.stock.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(28, 'inventory.stock.adjust', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(29, 'inventory.stock.transfer', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(30, 'customers.customer.view', 'web', '2026-11-26 01:22:07', '2026-11-26 01:22:07'),
(31, 'customers.customer.create', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(32, 'customers.customer.edit', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(33, 'customers.customer.delete', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(34, 'suppliers.supplier.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(35, 'suppliers.supplier.create', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(36, 'suppliers.supplier.edit', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(37, 'suppliers.supplier.delete', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(38, 'accounts.account.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(39, 'accounts.account.manage', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(40, 'accounts.expense.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(41, 'accounts.expense.create', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(42, 'accounts.expense.delete', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(43, 'hr.staff.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(44, 'hr.staff.manage', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(45, 'reports.report.sales', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(46, 'reports.report.profit', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(47, 'reports.report.stock', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(48, 'reports.report.expiry', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(49, 'reports.report.export', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(50, 'settings.users.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(51, 'settings.users.create', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(52, 'settings.users.edit', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(53, 'settings.users.delete', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(54, 'settings.roles.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(55, 'settings.roles.manage', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(56, 'settings.general.view', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(57, 'settings.general.edit', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(58, 'settings.backup.run', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(59, 'inventory.location.view', 'web', '2026-11-26 22:53:41', '2026-11-26 22:53:41'),
(60, 'inventory.location.create', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(61, 'inventory.location.edit', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(62, 'inventory.tgn.view', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(63, 'inventory.tgn.create', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(64, 'inventory.tgn.accept', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(65, 'inventory.tgn.cancel', 'web', '2026-11-26 22:53:42', '2026-11-26 22:53:42'),
(66, 'pos.sale.view', 'web', '2026-11-27 22:03:47', '2026-11-27 22:03:47'),
(67, 'inventory.request.view', 'web', '2026-11-28 09:30:10', '2026-11-28 09:30:10'),
(68, 'inventory.request.create', 'web', '2026-11-28 09:30:10', '2026-11-28 09:30:10'),
(69, 'inventory.request.handle', 'web', '2026-11-28 09:30:10', '2026-11-28 09:30:10'),
(70, 'inventory.request.cancel', 'web', '2026-11-28 09:30:10', '2026-11-28 09:30:10'),
(71, 'inventory.itemtransfer.view', 'web', '2026-11-29 22:23:04', '2026-11-29 22:23:04'),
(72, 'inventory.itemtransfer.create', 'web', '2026-11-29 22:23:05', '2026-11-29 22:23:05'),
(73, 'inventory.itemtransfer.accept', 'web', '2026-11-29 22:23:05', '2026-11-29 22:23:05'),
(74, 'inventory.itemtransfer.cancel', 'web', '2026-11-29 22:23:05', '2026-11-29 22:23:05'),
(75, 'inventory.adjustment.view', 'web', '2026-12-27 23:17:15', '2026-12-27 23:17:15'),
(76, 'inventory.adjustment.create', 'web', '2026-12-27 23:17:15', '2026-12-27 23:17:15'),
(77, 'customers.payment.receive', 'web', '2026-12-28 03:12:16', '2026-12-28 03:12:16'),
(78, 'customers.credit.sell', 'web', '2026-12-28 03:12:16', '2026-12-28 03:12:16'),
(79, 'settings.company.view', 'web', '2026-12-28 04:25:24', '2026-12-28 04:25:24'),
(80, 'settings.company.edit', 'web', '2026-12-28 04:25:24', '2026-12-28 04:25:24'),
(81, 'distribution.order.view', 'web', '2026-12-28 23:34:15', '2026-12-28 23:34:15'),
(82, 'distribution.order.create', 'web', '2026-12-28 23:34:16', '2026-12-28 23:34:16'),
(83, 'distribution.order.dispatch', 'web', '2026-12-28 23:34:16', '2026-12-28 23:34:16'),
(84, 'distribution.order.deliver', 'web', '2026-12-28 23:34:16', '2026-12-28 23:34:16'),
(85, 'distribution.order.cancel', 'web', '2026-12-28 23:34:16', '2026-12-28 23:34:16'),
(86, 'distribution.master.manage', 'web', '2026-12-28 23:34:16', '2026-12-28 23:34:16'),
(87, 'accounts.payable.view', 'web', '2026-12-30 03:37:53', '2026-12-30 03:37:53'),
(88, 'accounts.payable.pay', 'web', '2026-12-30 03:37:53', '2026-12-30 03:37:53'),
(89, 'accounts.dayend.view', 'web', '2026-12-30 03:37:53', '2026-12-30 03:37:53'),
(90, 'accounts.dayend.close', 'web', '2026-12-30 03:37:53', '2026-12-30 03:37:53'),
(91, 'hr.attendance.view', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(92, 'hr.attendance.mark', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(93, 'hr.advance.view', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(94, 'hr.advance.manage', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(95, 'hr.payroll.view', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(96, 'hr.payroll.prepare', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27'),
(97, 'hr.payroll.pay', 'web', '2027-01-01 22:36:27', '2027-01-01 22:36:27');

-- --------------------------------------------------------

--
-- Table structure for table `personal_access_tokens`
--

CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `personal_access_tokens`
--

INSERT INTO `personal_access_tokens` (`id`, `tokenable_type`, `tokenable_id`, `name`, `token`, `abilities`, `last_used_at`, `expires_at`, `created_at`, `updated_at`) VALUES
(6, 'App\\Models\\User', 3, 'web', 'c511a8aefaa769fbd6b41fbae5bd5d487cd8e6cfedd3da745a600745f68d5996', '[\"*\"]', '2026-11-28 01:34:58', NULL, '2026-11-28 01:28:56', '2026-11-28 01:34:58'),
(7, 'App\\Models\\User', 1, 'web', '7c600f24cff4d01b0514ba5df0bd5085324bcfa64d30b38fc841274b702f6e7e', '[\"*\"]', '2026-11-30 06:30:29', NULL, '2026-11-28 10:00:24', '2026-11-30 06:30:29'),
(8, 'App\\Models\\User', 1, 'web', '11bb73211ab012c84ef5641fd346b1b904e49264903090e07cb7269c6f4f3a1d', '[\"*\"]', '2026-12-01 06:27:46', NULL, '2026-11-30 21:50:51', '2026-12-01 06:27:46'),
(9, 'App\\Models\\User', 1, 'web', '17e2a6a064614b51ae932e02f2901c58039bb03dda44f580d1e3eefd6bfe99bd', '[\"*\"]', '2026-12-01 21:49:45', NULL, '2026-12-01 21:33:13', '2026-12-01 21:49:45'),
(10, 'App\\Models\\User', 1, 'web', 'fe95e13f6baf50ff10be3bb07b4bf822b2a365e34d4c7851acb83db0a46da69d', '[\"*\"]', '2026-12-02 07:22:25', NULL, '2026-12-01 21:50:06', '2026-12-02 07:22:25'),
(11, 'App\\Models\\User', 1, 'web', '55112382681a9bc4da8f1216dfe8341243e93a48ce4a359cc2c82f3c67b53d2d', '[\"*\"]', '2026-12-04 23:02:16', NULL, '2026-12-02 22:03:58', '2026-12-04 23:02:16'),
(12, 'App\\Models\\User', 1, 'web', 'e8e7ce378a4cdbd3001ad79c6556075ce77bfe0148e86c772fad420c4416ef26', '[\"*\"]', '2026-12-05 02:47:48', NULL, '2026-12-04 23:04:25', '2026-12-05 02:47:48'),
(13, 'App\\Models\\User', 1, 'web', '366b7a94b0279f88cd08392e45fd2c98e14224eb83be7b0ec983d9b067f166ae', '[\"*\"]', '2026-12-27 22:39:40', NULL, '2026-12-05 04:54:57', '2026-12-27 22:39:40'),
(14, 'App\\Models\\User', 1, 'web', 'd9d7972f9a75a3bba0e84917ee04780660f69dbce196786fde541e63a854125d', '[\"*\"]', '2026-12-07 22:54:04', NULL, '2026-12-05 04:56:19', '2026-12-07 22:54:04'),
(15, 'App\\Models\\User', 1, 'web', '9506abea9380cceb93dc4af58628d46af3c15c3ee78d760aca826668ce511ed3', '[\"*\"]', '2026-12-09 23:03:00', NULL, '2026-12-08 22:38:01', '2026-12-09 23:03:00'),
(16, 'App\\Models\\User', 1, 'web', 'dfc385a4dadee6dc9aac3f4228f09c0138996f2d7e27cf0ec0ac31f209e6e34a', '[\"*\"]', '2026-12-15 06:31:32', NULL, '2026-12-15 01:18:59', '2026-12-15 06:31:32'),
(17, 'App\\Models\\User', 1, 'web', '34d8962ce759c90c5da9a9203c8ec6da16d5625854ed92c1608b27aad91a68ea', '[\"*\"]', '2026-12-28 06:28:45', NULL, '2026-12-27 22:39:47', '2026-12-28 06:28:45'),
(18, 'App\\Models\\User', 1, 'web', 'ce316aae7b060a3d224ae08eead8552da09a33aba55ca3956b53bab85ffe6794', '[\"*\"]', '2027-01-02 01:04:32', NULL, '2026-12-28 22:28:04', '2027-01-02 01:04:32');

-- --------------------------------------------------------

--
-- Table structure for table `pos_drafts`
--

CREATE TABLE `pos_drafts` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `terminal_id` bigint(20) UNSIGNED DEFAULT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `pos_drafts`
--

INSERT INTO `pos_drafts` (`id`, `branch_id`, `user_id`, `terminal_id`, `data`, `created_at`, `updated_at`) VALUES
(7, 4, 1, 4, '{\"discount\":0,\"prescription\":null,\"cart\":[{\"key\":30,\"qty\":1,\"disc\":0,\"discType\":\"%\"}]}', '2026-12-05 05:04:31', '2026-12-05 05:04:31');

-- --------------------------------------------------------

--
-- Table structure for table `pos_terminals`
--

CREATE TABLE `pos_terminals` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(10) NOT NULL,
  `name` varchar(60) NOT NULL,
  `next_no` bigint(20) UNSIGNED NOT NULL DEFAULT 1,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `pos_terminals`
--

INSERT INTO `pos_terminals` (`id`, `branch_id`, `code`, `name`, `next_no`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 1, 'P1', 'Pos1', 1, 1, '2026-11-30 22:36:26', '2026-11-30 22:36:26'),
(2, 1, 'P2', 'POS 2', 1, 1, '2026-11-30 22:39:43', '2026-11-30 22:39:43'),
(3, 2, 'P1', 'POS 1', 1, 1, '2026-11-30 22:40:01', '2026-11-30 22:40:01'),
(4, 4, 'B1', 'POS 1', 1, 1, '2026-11-30 23:32:59', '2026-11-30 23:37:48'),
(5, 3, 'M1', 'POS 1', 8, 1, '2026-11-30 23:34:28', '2026-12-05 04:57:42');

-- --------------------------------------------------------

--
-- Table structure for table `prescriptions`
--

CREATE TABLE `prescriptions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `rx_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `uploaded_by` bigint(20) UNSIGNED DEFAULT NULL,
  `image_path` varchar(255) NOT NULL,
  `image_mime` varchar(40) NOT NULL,
  `status` varchar(12) NOT NULL DEFAULT 'scanned',
  `ai_result` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`ai_result`)),
  `ai_error` varchar(500) DEFAULT NULL,
  `patient_name` varchar(150) DEFAULT NULL,
  `doctor_name` varchar(150) DEFAULT NULL,
  `verified_items` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`verified_items`)),
  `verified_by` bigint(20) UNSIGNED DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT NULL,
  `sale_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `prescriptions`
--

INSERT INTO `prescriptions` (`id`, `rx_no`, `branch_id`, `uploaded_by`, `image_path`, `image_mime`, `status`, `ai_result`, `ai_error`, `patient_name`, `doctor_name`, `verified_items`, `verified_by`, `verified_at`, `sale_id`, `created_at`, `updated_at`) VALUES
(1, 'RX-000001', 3, 1, 'prescriptions/3/2026-12/zjq7uBNRVZB4nWOqJ0HBMZTmVoDnsZx1PAGEKQsC.jpg', 'image/jpeg', 'discarded', NULL, 'AI error (401): invalid x-api-key', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-05 00:41:38', '2026-12-05 00:49:15'),
(2, 'RX-000002', 3, 1, 'prescriptions/3/2026-12/m48oxAWmFEJFf7WIMeTWuw4bhnE4sUjStOALHWqi.jpg', 'image/jpeg', 'discarded', NULL, 'AI error (401): invalid x-api-key', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-05 00:45:20', '2026-12-05 00:45:31'),
(3, 'RX-000003', 3, 1, 'prescriptions/3/2026-12/Haz8vlH4uxgFDPurzanzJBULzm5X1gkwTijS51v8.jpg', 'image/jpeg', 'discarded', NULL, 'AI error (401): invalid x-api-key', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-05 00:46:10', '2026-12-05 00:49:26'),
(4, 'RX-000004', 3, 1, 'prescriptions/3/2026-12/SPuLvIqpsscrU3n4MQ2Yczxw0M5kKm05QPOsI81K.jpg', 'image/jpeg', 'discarded', NULL, 'AI error (401): invalid x-api-key', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-05 00:47:19', '2026-12-05 00:49:30'),
(5, 'RX-000005', 3, 1, 'prescriptions/3/2026-12/l9HjsOiQCb7vUd0rdNRx0SGK4kmiTDlAZF6Qz0R3.jpg', 'image/jpeg', 'failed', NULL, 'cURL error 6: Could not resolve host: api.anthropic.com (see https://curl.se/libcurl/c/libcurl-errors.html) for https://api.anthropic.com/v1/messages', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-05 04:56:45', '2026-12-05 04:56:46'),
(6, 'RX-000006', 1, 1, 'prescriptions/1/2026-12/QCafHyVfCBSLadWnoDtxydbJohNZsC6seMdu89Xa.jpg', 'image/jpeg', 'failed', NULL, 'cURL error 28: Connection timed out after 10008 milliseconds (see https://curl.se/libcurl/c/libcurl-errors.html) for https://api.anthropic.com/v1/messages', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-06 22:16:53', '2026-12-06 22:17:10'),
(7, 'RX-000007', 1, 1, 'prescriptions/1/2026-12/AXPtVM5CFkYPpAyRZkjbpEQ3rXV2g5JIFwMwz3EM.jpg', 'image/jpeg', 'failed', NULL, 'cURL error 28: Connection timed out after 10002 milliseconds (see https://curl.se/libcurl/c/libcurl-errors.html) for https://api.anthropic.com/v1/messages', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-06 22:20:30', '2026-12-06 22:20:40'),
(8, 'RX-000008', 1, 1, 'prescriptions/1/2026-12/d3c2NkEUiS9RYPEMldFFkV9qjOs7AzUs7thK69Gl.jpg', 'image/jpeg', 'failed', NULL, 'AI error (401): invalid x-api-key', NULL, NULL, NULL, NULL, NULL, NULL, '2026-12-06 22:21:21', '2026-12-06 22:21:23');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(255) DEFAULT NULL,
  `barcode` varchar(64) DEFAULT NULL,
  `name` varchar(150) NOT NULL,
  `generic_name` varchar(150) DEFAULT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `dosage_form` varchar(50) NOT NULL,
  `unit` varchar(30) NOT NULL DEFAULT 'pcs',
  `category_id` bigint(20) UNSIGNED DEFAULT NULL,
  `manufacturer` varchar(150) DEFAULT NULL,
  `cost_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `selling_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `reorder_level` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `rack` varchar(50) DEFAULT NULL,
  `requires_prescription` tinyint(1) NOT NULL DEFAULT 0,
  `is_controlled` tinyint(1) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `notes` text DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `code`, `barcode`, `name`, `generic_name`, `strength`, `dosage_form`, `unit`, `category_id`, `manufacturer`, `cost_price`, `selling_price`, `reorder_level`, `rack`, `requires_prescription`, `is_controlled`, `is_active`, `notes`, `deleted_at`, `created_at`, `updated_at`) VALUES
(1, 'P00001', '1234652', 'Metformin', 'Metformine', '500mg', 'Tablet', 'pcs', NULL, 'metformine', 120.00, 150.00, 10, '10', 0, 0, 1, NULL, NULL, '2026-11-26 02:55:28', '2026-11-26 06:05:58'),
(2, 'P00002', '6543131', 'Parasitamol', 'Paracitamol', '50ml', 'Tablet', 'pcs', NULL, 'Patacitamol', 5.00, 6.00, 10, '10', 0, 0, 1, NULL, NULL, '2026-11-27 22:47:26', '2026-11-27 22:47:26'),
(3, 'P00003', '6541131', 'Citazin', 'Citrazin', '5mg', 'Tablet', 'pcs', NULL, 'Citrazin', 3.00, 5.00, 20, '12', 0, 0, 1, NULL, NULL, '2026-11-27 22:48:21', '2026-11-27 22:48:21'),
(4, 'MED001', '890123456001', 'Paracetamol 500mg', 'Paracetamol', '500mg', 'Tablet', 'pcs', NULL, 'Cipla', 2.00, 3.00, 100, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(5, 'MED002', '890123456002', 'Amoxicillin 500mg', 'Amoxicillin', '500mg', 'Capsule', 'pcs', NULL, 'Cipla', 15.00, 20.00, 50, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(6, 'MED003', '890123456003', 'Cetirizine 10mg', 'Cetirizine', '10mg', 'Tablet', 'pcs', NULL, 'Getz Pharma', 4.00, 6.00, 50, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(7, 'MED004', '890123456004', 'Omeprazole 20mg', 'Omeprazole', '20mg', 'Capsule', 'pcs', NULL, 'Cipla', 8.00, 12.00, 50, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(8, 'MED005', '890123456005', 'Metformin 500mg', 'Metformin', '500mg', 'Tablet', 'pcs', NULL, 'Sun Pharma', 3.00, 5.00, 100, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(9, 'MED006', '890123456006', 'Vitamin C 500mg', 'Ascorbic Acid', '500mg', 'Tablet', 'pcs', NULL, 'Nature Made', 5.00, 8.00, 50, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(10, 'MED007', '890123456007', 'Azithromycin 500mg', 'Azithromycin', '500mg', 'Tablet', 'pcs', NULL, 'Cipla', 25.00, 35.00, 30, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(11, 'MED008', '890123456008', 'Ibuprofen 400mg', 'Ibuprofen', '400mg', 'Tablet', 'pcs', NULL, 'Abbott', 4.00, 7.00, 50, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(12, 'MED009', '890123456009', 'Diclofenac 50mg', 'Diclofenac', '50mg', 'Tablet', 'pcs', NULL, 'Novartis', 5.00, 8.00, 50, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(13, 'MED010', '890123456010', 'Salbutamol Inhaler', 'Salbutamol', '100mcg', 'Inhaler', 'pcs', NULL, 'GSK', 450.00, 550.00, 10, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(14, 'MED011', '890123456011', 'ORS Sachet', 'Oral Rehydration Salts', '', 'Sachet', 'pcs', NULL, 'Cipla', 30.00, 40.00, 30, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(15, 'MED012', '890123456012', 'Paracetamol Syrup', 'Paracetamol', '120mg/5ml', 'Syrup', 'bottle', NULL, 'GSK', 180.00, 220.00, 20, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(16, 'MED013', '890123456013', 'Cough Syrup', 'Dextromethorphan', '15mg/5ml', 'Syrup', 'bottle', NULL, 'Abans', 250.00, 320.00, 15, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(17, 'MED014', '890123456014', 'Amlodipine 5mg', 'Amlodipine', '5mg', 'Tablet', 'pcs', NULL, 'Pfizer', 6.00, 9.00, 50, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(18, 'MED015', '890123456015', 'Losartan 50mg', 'Losartan', '50mg', 'Tablet', 'pcs', NULL, 'Cipla', 8.00, 12.00, 50, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(19, 'MED016', '890123456016', 'Vitamin B Complex', 'Vitamin B Complex', '', 'Tablet', 'pcs', NULL, 'Nature Made', 5.00, 8.00, 50, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(20, 'MED017', '890123456017', 'Hydrocortisone Cream', 'Hydrocortisone', '1%', 'Cream', 'tube', NULL, 'GSK', 180.00, 250.00, 15, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(21, 'MED018', '890123456018', 'Clotrimazole Cream', 'Clotrimazole', '1%', 'Cream', 'tube', NULL, 'Bayer', 150.00, 220.00, 15, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(22, 'MED019', '890123456019', 'Insulin Injection', 'Human Insulin', '100IU/ml', 'Injection', 'vial', NULL, 'Novo Nordisk', 1200.00, 1450.00, 10, NULL, 1, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12'),
(23, 'MED020', '890123456020', 'Antacid Suspension', 'Aluminium Hydroxide + Magnesium Hydroxide', '', 'Suspension', 'bottle', NULL, 'GSK', 220.00, 290.00, 15, NULL, 0, 0, 1, NULL, NULL, '2026-11-28 00:37:12', '2026-11-28 00:37:12');

-- --------------------------------------------------------

--
-- Table structure for table `product_batches`
--

CREATE TABLE `product_batches` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date NOT NULL,
  `cost_price` decimal(12,2) NOT NULL,
  `selling_price` decimal(12,2) NOT NULL,
  `qty_on_hand` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `product_batches`
--

INSERT INTO `product_batches` (`id`, `product_id`, `branch_id`, `batch_no`, `expiry_date`, `cost_price`, `selling_price`, `qty_on_hand`, `created_at`, `updated_at`) VALUES
(1, 1, 2, '1', '2026-12-24', 120.00, 160.00, 67, '2026-11-27 22:51:58', '2026-11-28 10:21:30'),
(2, 2, 2, '21213', '2027-01-07', 5.00, 7.00, 489, '2026-11-27 22:51:58', '2026-11-28 10:21:30'),
(3, 3, 2, '1315', '2027-02-24', 3.00, 7.00, 987, '2026-11-27 22:51:58', '2026-11-28 10:21:30'),
(4, 4, 2, 'DEMO-MED001', '2027-11-28', 2.00, 3.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(5, 5, 2, 'DEMO-MED002', '2027-11-28', 15.00, 20.00, 88, '2026-11-28 01:07:16', '2026-11-30 03:26:29'),
(6, 6, 2, 'DEMO-MED003', '2027-11-28', 4.00, 6.00, 85, '2026-11-28 01:07:16', '2026-11-30 03:26:29'),
(7, 7, 2, 'DEMO-MED004', '2027-11-28', 8.00, 12.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(8, 8, 2, 'DEMO-MED005', '2027-11-28', 3.00, 5.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(9, 9, 2, 'DEMO-MED006', '2027-11-28', 5.00, 8.00, 90, '2026-11-28 01:07:16', '2026-11-28 01:18:39'),
(10, 10, 2, 'DEMO-MED007', '2027-11-28', 25.00, 35.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(11, 11, 2, 'DEMO-MED008', '2027-11-28', 4.00, 7.00, 90, '2026-11-28 01:07:16', '2026-11-28 01:18:39'),
(12, 12, 2, 'DEMO-MED009', '2027-11-28', 5.00, 8.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(13, 13, 2, 'DEMO-MED010', '2027-11-28', 450.00, 550.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(14, 14, 2, 'DEMO-MED011', '2027-11-28', 30.00, 40.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(15, 15, 2, 'DEMO-MED012', '2027-11-28', 180.00, 220.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(16, 16, 2, 'DEMO-MED013', '2027-11-28', 250.00, 320.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(17, 17, 2, 'DEMO-MED014', '2027-11-28', 6.00, 9.00, 90, '2026-11-28 01:07:16', '2026-11-30 03:26:29'),
(18, 18, 2, 'DEMO-MED015', '2027-11-28', 8.00, 12.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(19, 19, 2, 'DEMO-MED016', '2027-11-28', 5.00, 8.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(20, 20, 2, 'DEMO-MED017', '2027-11-28', 180.00, 250.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(21, 21, 2, 'DEMO-MED018', '2027-11-28', 150.00, 220.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(22, 22, 2, 'DEMO-MED019', '2027-11-28', 1200.00, 1450.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(23, 23, 2, 'DEMO-MED020', '2027-11-28', 220.00, 290.00, 100, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(24, 1, 1, '1', '2026-12-24', 120.00, 160.00, 0, '2026-11-28 01:19:05', '2026-11-28 01:29:40'),
(25, 5, 1, 'DEMO-MED002', '2027-11-28', 15.00, 20.00, 1, '2026-11-28 01:19:05', '2026-11-28 10:12:22'),
(26, 9, 1, 'DEMO-MED006', '2027-11-28', 5.00, 8.00, 0, '2026-11-28 01:19:05', '2026-11-28 01:29:40'),
(27, 11, 1, 'DEMO-MED008', '2027-11-28', 4.00, 7.00, 0, '2026-11-28 01:19:05', '2026-11-28 01:20:38'),
(28, 1, 3, '654321321', '2027-01-19', 120.00, 160.00, 900, '2026-11-30 23:21:07', '2026-12-27 23:29:45'),
(29, 1, 3, '65461321', '2027-01-27', 120.00, 150.00, 1497, '2026-11-30 23:33:39', '2026-12-01 22:39:37'),
(30, 1, 4, '654321321', '2027-01-19', 120.00, 160.00, 499, '2026-11-30 23:34:51', '2026-12-05 05:00:48'),
(31, 17, 3, '4564', '2027-01-20', 6.00, 9.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(32, 17, 3, '5454', '2027-01-20', 6.00, 9.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(33, 23, 3, '5112', '2027-02-17', 220.00, 290.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(34, 6, 3, '454', '2027-01-27', 4.00, 6.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(35, 3, 3, '6564', '2027-02-25', 3.00, 5.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(36, 16, 3, '65', '2027-02-24', 250.00, 320.00, 50, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(37, 21, 3, '651', '2027-02-18', 150.00, 220.00, 200, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(38, 12, 3, '5654', '2027-02-25', 5.00, 8.00, 1500, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(39, 1, 1, '654321321', '2027-01-19', 120.00, 160.00, 1, '2026-12-05 05:31:19', '2026-12-05 05:31:19');

-- --------------------------------------------------------

--
-- Table structure for table `purchases`
--

CREATE TABLE `purchases` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `grn_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `supplier_id` bigint(20) UNSIGNED DEFAULT NULL,
  `invoice_no` varchar(60) DEFAULT NULL,
  `purchase_date` date NOT NULL,
  `total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `notes` varchar(500) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `payment_type` varchar(10) NOT NULL DEFAULT 'cash',
  `credit_period_days` smallint(5) UNSIGNED DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `paid_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `payment_status` varchar(10) NOT NULL DEFAULT 'paid'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `purchases`
--

INSERT INTO `purchases` (`id`, `grn_no`, `branch_id`, `supplier_id`, `invoice_no`, `purchase_date`, `total`, `notes`, `created_by`, `created_at`, `updated_at`, `payment_type`, `credit_period_days`, `due_date`, `paid_amount`, `payment_status`) VALUES
(1, 'GRN-000001', 2, 1, 'INV65431321', '2026-11-28', 17500.00, NULL, 1, '2026-11-27 22:51:58', '2026-11-27 22:51:58', 'credit', 64, '2027-01-31', 0.00, 'unpaid'),
(2, 'GRN-000002', 2, NULL, 'DEMO-INV-001', '2026-11-28', 275000.00, 'Demo Opening Stock Purchase', 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16', 'cash', NULL, NULL, 275000.00, 'paid'),
(3, 'GRN-000003', 3, 1, NULL, '2026-12-01', 180000.00, NULL, 1, '2026-11-30 23:21:07', '2026-11-30 23:21:07', 'cash', NULL, NULL, 180000.00, 'paid'),
(4, 'GRN-000004', 3, NULL, NULL, '2026-12-01', 180000.00, NULL, 1, '2026-11-30 23:33:39', '2026-11-30 23:33:39', 'cash', NULL, NULL, 180000.00, 'paid'),
(5, 'GRN-000005', 3, 1, 'inv000321321', '2026-12-02', 408500.00, NULL, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56', 'cash', NULL, NULL, 408500.00, 'paid');

-- --------------------------------------------------------

--
-- Table structure for table `purchase_items`
--

CREATE TABLE `purchase_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `purchase_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date NOT NULL,
  `qty` int(11) NOT NULL,
  `cost_price` decimal(12,2) NOT NULL,
  `selling_price` decimal(12,2) NOT NULL,
  `line_total` decimal(14,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `purchase_items`
--

INSERT INTO `purchase_items` (`id`, `purchase_id`, `product_id`, `batch_id`, `batch_no`, `expiry_date`, `qty`, `cost_price`, `selling_price`, `line_total`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, '1', '2026-12-24', 100, 120.00, 160.00, 12000.00, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(2, 1, 2, 2, '21213', '2027-01-07', 500, 5.00, 7.00, 2500.00, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(3, 1, 3, 3, '1315', '2027-02-24', 1000, 3.00, 7.00, 3000.00, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(4, 2, 4, 4, 'DEMO-MED001', '2027-11-28', 100, 2.00, 3.00, 200.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(5, 2, 5, 5, 'DEMO-MED002', '2027-11-28', 100, 15.00, 20.00, 1500.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(6, 2, 6, 6, 'DEMO-MED003', '2027-11-28', 100, 4.00, 6.00, 400.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(7, 2, 7, 7, 'DEMO-MED004', '2027-11-28', 100, 8.00, 12.00, 800.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(8, 2, 8, 8, 'DEMO-MED005', '2027-11-28', 100, 3.00, 5.00, 300.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(9, 2, 9, 9, 'DEMO-MED006', '2027-11-28', 100, 5.00, 8.00, 500.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(10, 2, 10, 10, 'DEMO-MED007', '2027-11-28', 100, 25.00, 35.00, 2500.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(11, 2, 11, 11, 'DEMO-MED008', '2027-11-28', 100, 4.00, 7.00, 400.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(12, 2, 12, 12, 'DEMO-MED009', '2027-11-28', 100, 5.00, 8.00, 500.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(13, 2, 13, 13, 'DEMO-MED010', '2027-11-28', 100, 450.00, 550.00, 45000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(14, 2, 14, 14, 'DEMO-MED011', '2027-11-28', 100, 30.00, 40.00, 3000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(15, 2, 15, 15, 'DEMO-MED012', '2027-11-28', 100, 180.00, 220.00, 18000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(16, 2, 16, 16, 'DEMO-MED013', '2027-11-28', 100, 250.00, 320.00, 25000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(17, 2, 17, 17, 'DEMO-MED014', '2027-11-28', 100, 6.00, 9.00, 600.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(18, 2, 18, 18, 'DEMO-MED015', '2027-11-28', 100, 8.00, 12.00, 800.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(19, 2, 19, 19, 'DEMO-MED016', '2027-11-28', 100, 5.00, 8.00, 500.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(20, 2, 20, 20, 'DEMO-MED017', '2027-11-28', 100, 180.00, 250.00, 18000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(21, 2, 21, 21, 'DEMO-MED018', '2027-11-28', 100, 150.00, 220.00, 15000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(22, 2, 22, 22, 'DEMO-MED019', '2027-11-28', 100, 1200.00, 1450.00, 120000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(23, 2, 23, 23, 'DEMO-MED020', '2027-11-28', 100, 220.00, 290.00, 22000.00, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(24, 3, 1, 28, '654321321', '2027-01-19', 1500, 120.00, 160.00, 180000.00, '2026-11-30 23:21:07', '2026-11-30 23:21:07'),
(25, 4, 1, 29, '65461321', '2027-01-27', 1500, 120.00, 150.00, 180000.00, '2026-11-30 23:33:39', '2026-11-30 23:33:39'),
(26, 5, 17, 31, '4564', '2027-01-20', 1500, 6.00, 9.00, 9000.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(27, 5, 17, 32, '5454', '2027-01-20', 1500, 6.00, 9.00, 9000.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(28, 5, 23, 33, '5112', '2027-02-17', 1500, 220.00, 290.00, 330000.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(29, 5, 6, 34, '454', '2027-01-27', 1500, 4.00, 6.00, 6000.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(30, 5, 3, 35, '6564', '2027-02-25', 1500, 3.00, 5.00, 4500.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(31, 5, 16, 36, '65', '2027-02-24', 50, 250.00, 320.00, 12500.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(32, 5, 21, 37, '651', '2027-02-18', 200, 150.00, 220.00, 30000.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(33, 5, 12, 38, '5654', '2027-02-25', 1500, 5.00, 8.00, 7500.00, '2026-12-01 23:00:56', '2026-12-01 23:00:56');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `guard_name` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `guard_name`, `created_at`, `updated_at`) VALUES
(1, 'Admin', 'web', '2026-11-26 01:22:08', '2026-11-26 01:22:08'),
(7, 'Manager', 'web', '2026-11-27 22:24:58', '2026-11-27 22:24:58');

-- --------------------------------------------------------

--
-- Table structure for table `role_has_permissions`
--

CREATE TABLE `role_has_permissions` (
  `permission_id` bigint(20) UNSIGNED NOT NULL,
  `role_id` bigint(20) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_has_permissions`
--

INSERT INTO `role_has_permissions` (`permission_id`, `role_id`) VALUES
(1, 1),
(1, 7),
(2, 1),
(2, 7),
(3, 1),
(3, 7),
(4, 1),
(4, 7),
(5, 1),
(5, 7),
(6, 1),
(6, 7),
(7, 1),
(7, 7),
(8, 1),
(8, 7),
(9, 1),
(9, 7),
(10, 1),
(10, 7),
(11, 1),
(11, 7),
(12, 1),
(12, 7),
(13, 1),
(13, 7),
(14, 1),
(14, 7),
(15, 1),
(15, 7),
(16, 1),
(16, 7),
(17, 1),
(17, 7),
(18, 1),
(18, 7),
(19, 1),
(19, 7),
(20, 1),
(20, 7),
(21, 1),
(21, 7),
(22, 1),
(22, 7),
(23, 1),
(23, 7),
(24, 1),
(24, 7),
(25, 1),
(25, 7),
(26, 1),
(26, 7),
(27, 1),
(27, 7),
(28, 1),
(28, 7),
(29, 1),
(29, 7),
(30, 1),
(30, 7),
(31, 1),
(31, 7),
(32, 1),
(32, 7),
(33, 1),
(33, 7),
(34, 1),
(34, 7),
(35, 1),
(35, 7),
(36, 1),
(36, 7),
(37, 1),
(37, 7),
(38, 1),
(38, 7),
(39, 1),
(39, 7),
(40, 1),
(40, 7),
(41, 1),
(41, 7),
(42, 1),
(42, 7),
(43, 1),
(43, 7),
(44, 1),
(44, 7),
(45, 1),
(45, 7),
(46, 1),
(46, 7),
(47, 1),
(47, 7),
(48, 1),
(48, 7),
(49, 1),
(49, 7),
(50, 1),
(50, 7),
(51, 1),
(51, 7),
(52, 1),
(52, 7),
(53, 1),
(53, 7),
(54, 1),
(55, 1),
(56, 1),
(56, 7),
(57, 1),
(57, 7),
(58, 1),
(58, 7),
(59, 1),
(59, 7),
(60, 1),
(60, 7),
(61, 1),
(61, 7),
(62, 1),
(62, 7),
(63, 1),
(63, 7),
(64, 1),
(64, 7),
(65, 1),
(65, 7),
(66, 1),
(66, 7),
(67, 1),
(67, 7),
(68, 1),
(68, 7),
(69, 1),
(69, 7),
(70, 1),
(70, 7),
(71, 1),
(71, 7),
(72, 1),
(72, 7),
(73, 1),
(73, 7),
(74, 1),
(74, 7),
(75, 7),
(76, 7),
(77, 7),
(78, 7),
(79, 7),
(80, 7),
(81, 7),
(82, 7),
(83, 7),
(84, 7),
(85, 7),
(86, 7),
(87, 1),
(87, 7),
(88, 1),
(88, 7),
(89, 1),
(89, 7),
(90, 1),
(90, 7),
(91, 1),
(91, 7),
(92, 1),
(92, 7),
(93, 1),
(93, 7),
(94, 1),
(95, 1),
(96, 1),
(97, 1);

-- --------------------------------------------------------

--
-- Table structure for table `sales`
--

CREATE TABLE `sales` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `invoice_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `terminal_id` bigint(20) UNSIGNED DEFAULT NULL,
  `customer_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `subtotal` decimal(14,2) NOT NULL,
  `item_discount_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `bill_discount_percent` decimal(5,2) NOT NULL DEFAULT 0.00,
  `bill_discount_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `total` decimal(14,2) NOT NULL,
  `payment_method` varchar(10) NOT NULL,
  `payment_ref` varchar(60) DEFAULT NULL,
  `received_amount` decimal(14,2) NOT NULL,
  `change_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `credit_amount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `rx_verified` tinyint(1) NOT NULL DEFAULT 0,
  `status` varchar(10) NOT NULL DEFAULT 'completed',
  `void_reason` varchar(500) DEFAULT NULL,
  `voided_by` bigint(20) UNSIGNED DEFAULT NULL,
  `voided_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sales`
--

INSERT INTO `sales` (`id`, `invoice_no`, `branch_id`, `terminal_id`, `customer_id`, `user_id`, `subtotal`, `item_discount_total`, `bill_discount_percent`, `bill_discount_amount`, `total`, `payment_method`, `payment_ref`, `received_amount`, `change_amount`, `credit_amount`, `rx_verified`, `status`, `void_reason`, `voided_by`, `voided_at`, `created_at`, `updated_at`) VALUES
(1, 'INV-000001', 2, NULL, NULL, 1, 181.00, 0.00, 0.00, 0.00, 181.00, 'cash', NULL, 200.00, 19.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-11-27 22:55:37', '2026-11-27 22:55:37'),
(2, 'INV-000002', 2, NULL, NULL, 1, 160.00, 0.00, 0.00, 0.00, 160.00, 'card', '1212', 160.00, 0.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-11-27 23:44:54', '2026-11-27 23:44:54'),
(3, 'INV-000003', 1, NULL, NULL, 1, 1870.00, 0.00, 0.00, 0.00, 1870.00, 'card', '1870', 1870.00, 0.00, 0.00, 1, 'completed', NULL, NULL, NULL, '2026-11-28 01:20:38', '2026-11-28 01:20:38'),
(4, 'INV-000004', 1, NULL, NULL, 3, 1680.00, 0.00, 0.00, 0.00, 1680.00, 'cash', NULL, 2000.00, 320.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-11-28 01:29:40', '2026-11-28 01:29:40'),
(5, 'INV-000005', 2, NULL, NULL, 1, 1907.00, 0.00, 0.00, 0.00, 1907.00, 'cash', NULL, 2000.00, 93.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-11-28 10:21:30', '2026-11-28 10:21:30'),
(6, 'INV-000006', 2, NULL, NULL, 1, 200.00, 0.00, 0.00, 0.00, 200.00, 'cash', NULL, 200.00, 0.00, 0.00, 1, 'completed', NULL, NULL, NULL, '2026-11-30 03:26:29', '2026-11-30 03:26:29'),
(7, 'MHGW-M1-000001', 3, 5, NULL, 1, 160.00, 0.00, 0.00, 0.00, 160.00, 'cash', NULL, 200.00, 40.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-01 05:54:19', '2026-12-01 05:54:19'),
(8, 'MHGW-M1-000002', 3, 5, NULL, 1, 150.00, 0.00, 0.00, 0.00, 150.00, 'cash', NULL, 200.00, 50.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-01 05:58:50', '2026-12-01 05:58:50'),
(9, 'MHGW-M1-000003', 3, 5, NULL, 1, 150.00, 0.00, 0.00, 0.00, 150.00, 'cash', NULL, 200.00, 50.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-01 06:00:45', '2026-12-01 06:00:45'),
(10, 'MHGW-M1-000004', 3, 5, NULL, 1, 160.00, 0.00, 0.00, 0.00, 160.00, 'cash', NULL, 200.00, 40.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-01 22:39:01', '2026-12-01 22:39:01'),
(11, 'MHGW-M1-000005', 3, 5, NULL, 1, 150.00, 0.00, 0.00, 0.00, 150.00, 'cash', NULL, 150.00, 0.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-01 22:39:37', '2026-12-01 22:39:37'),
(12, 'MHGW-M1-000006', 3, 5, NULL, 1, 640.00, 0.00, 0.00, 0.00, 640.00, 'cash', NULL, 1000.00, 360.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-03 06:00:21', '2026-12-03 06:00:21'),
(13, 'MHGW-M1-000007', 3, 5, NULL, 1, 480.00, 0.00, 0.00, 0.00, 480.00, 'cash', NULL, 500.00, 20.00, 0.00, 0, 'completed', NULL, NULL, NULL, '2026-12-05 04:57:42', '2026-12-05 04:57:42');

-- --------------------------------------------------------

--
-- Table structure for table `sale_items`
--

CREATE TABLE `sale_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `sale_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `dosage_form` varchar(50) DEFAULT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date NOT NULL,
  `qty` int(11) NOT NULL,
  `unit_price` decimal(12,2) NOT NULL,
  `cost_price` decimal(12,2) NOT NULL,
  `discount_type` varchar(3) NOT NULL DEFAULT '%',
  `discount_value` decimal(12,2) NOT NULL DEFAULT 0.00,
  `discount_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `line_total` decimal(14,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `returned_qty` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sale_items`
--

INSERT INTO `sale_items` (`id`, `sale_id`, `product_id`, `batch_id`, `product_name`, `strength`, `dosage_form`, `batch_no`, `expiry_date`, `qty`, `unit_price`, `cost_price`, `discount_type`, `discount_value`, `discount_amount`, `line_total`, `created_at`, `updated_at`, `returned_qty`) VALUES
(1, 1, 1, 1, 'Metformin', '500mg', 'Tablet', '1', '2026-12-24', 1, 160.00, 120.00, '%', 0.00, 0.00, 160.00, '2026-11-27 22:55:37', '2026-11-27 22:55:37', 0),
(2, 1, 3, 3, 'Citazin', '5mg', 'Tablet', '1315', '2027-02-24', 3, 7.00, 3.00, '%', 0.00, 0.00, 21.00, '2026-11-27 22:55:37', '2026-11-27 22:55:37', 0),
(3, 2, 1, 1, 'Metformin', '500mg', 'Tablet', '1', '2026-12-24', 1, 160.00, 120.00, '%', 0.00, 0.00, 160.00, '2026-11-27 23:44:54', '2026-11-27 23:44:54', 0),
(4, 3, 5, 25, 'Amoxicillin 500mg', '500mg', 'Capsule', 'DEMO-MED002', '2027-11-28', 10, 20.00, 15.00, '%', 0.00, 0.00, 200.00, '2026-11-28 01:20:38', '2026-11-28 01:20:38', 0),
(5, 3, 11, 27, 'Ibuprofen 400mg', '400mg', 'Tablet', 'DEMO-MED008', '2027-11-28', 10, 7.00, 4.00, '%', 0.00, 0.00, 70.00, '2026-11-28 01:20:38', '2026-11-28 01:20:38', 0),
(6, 3, 1, 24, 'Metformin', '500mg', 'Tablet', '1', '2026-12-24', 10, 160.00, 120.00, '%', 0.00, 0.00, 1600.00, '2026-11-28 01:20:38', '2026-11-28 01:20:38', 0),
(7, 4, 1, 24, 'Metformin', '500mg', 'Tablet', '1', '2026-12-24', 10, 160.00, 120.00, '%', 0.00, 0.00, 1600.00, '2026-11-28 01:29:40', '2026-11-28 01:29:40', 0),
(8, 4, 9, 26, 'Vitamin C 500mg', '500mg', 'Tablet', 'DEMO-MED006', '2027-11-28', 10, 8.00, 5.00, '%', 0.00, 0.00, 80.00, '2026-11-28 01:29:40', '2026-11-28 01:29:40', 0),
(9, 5, 1, 1, 'Metformin', '500mg', 'Tablet', '1', '2026-12-24', 11, 160.00, 120.00, '%', 0.00, 0.00, 1760.00, '2026-11-28 10:21:30', '2026-11-28 10:21:30', 0),
(10, 5, 2, 2, 'Parasitamol', '50ml', 'Tablet', '21213', '2027-01-07', 11, 7.00, 5.00, '%', 0.00, 0.00, 77.00, '2026-11-28 10:21:30', '2026-11-28 10:21:30', 0),
(11, 5, 3, 3, 'Citazin', '5mg', 'Tablet', '1315', '2027-02-24', 10, 7.00, 3.00, '%', 0.00, 0.00, 70.00, '2026-11-28 10:21:30', '2026-11-28 10:21:30', 0),
(12, 6, 17, 17, 'Amlodipine 5mg', '5mg', 'Tablet', 'DEMO-MED014', '2027-11-28', 10, 9.00, 6.00, '%', 0.00, 0.00, 90.00, '2026-11-30 03:26:29', '2026-11-30 03:26:29', 0),
(13, 6, 5, 5, 'Amoxicillin 500mg', '500mg', 'Capsule', 'DEMO-MED002', '2027-11-28', 1, 20.00, 15.00, '%', 0.00, 0.00, 20.00, '2026-11-30 03:26:29', '2026-11-30 03:26:29', 0),
(14, 6, 6, 6, 'Cetirizine 10mg', '10mg', 'Tablet', 'DEMO-MED003', '2027-11-28', 15, 6.00, 4.00, '%', 0.00, 0.00, 90.00, '2026-11-30 03:26:29', '2026-11-30 03:26:29', 0),
(15, 7, 1, 28, 'Metformin', '500mg', 'Tablet', '654321321', '2027-01-19', 1, 160.00, 120.00, '%', 0.00, 0.00, 160.00, '2026-12-01 05:54:19', '2026-12-01 05:54:19', 0),
(16, 8, 1, 29, 'Metformin', '500mg', 'Tablet', '65461321', '2027-01-27', 1, 150.00, 120.00, '%', 0.00, 0.00, 150.00, '2026-12-01 05:58:50', '2026-12-01 05:58:50', 0),
(17, 9, 1, 29, 'Metformin', '500mg', 'Tablet', '65461321', '2027-01-27', 1, 150.00, 120.00, '%', 0.00, 0.00, 150.00, '2026-12-01 06:00:45', '2026-12-01 06:00:45', 0),
(18, 10, 1, 28, 'Metformin', '500mg', 'Tablet', '654321321', '2027-01-19', 1, 160.00, 120.00, '%', 0.00, 0.00, 160.00, '2026-12-01 22:39:01', '2026-12-01 22:39:01', 0),
(19, 11, 1, 29, 'Metformin', '500mg', 'Tablet', '65461321', '2027-01-27', 1, 150.00, 120.00, '%', 0.00, 0.00, 150.00, '2026-12-01 22:39:37', '2026-12-01 22:39:37', 0),
(20, 12, 1, 28, 'Metformin', '500mg', 'Tablet', '654321321', '2027-01-19', 4, 160.00, 120.00, '%', 0.00, 0.00, 640.00, '2026-12-03 06:00:21', '2026-12-03 06:00:21', 0),
(21, 13, 1, 28, 'Metformin', '500mg', 'Tablet', '654321321', '2027-01-19', 3, 160.00, 120.00, '%', 0.00, 0.00, 480.00, '2026-12-05 04:57:42', '2026-12-05 04:57:42', 0);

-- --------------------------------------------------------

--
-- Table structure for table `sale_returns`
--

CREATE TABLE `sale_returns` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `return_no` varchar(30) NOT NULL,
  `sale_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `refund_total` decimal(14,2) NOT NULL DEFAULT 0.00,
  `refund_method` varchar(10) NOT NULL,
  `reason` varchar(500) NOT NULL,
  `restock` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `sale_return_items`
--

CREATE TABLE `sale_return_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `sale_return_id` bigint(20) UNSIGNED NOT NULL,
  `sale_item_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `qty` int(11) NOT NULL,
  `refund_amount` decimal(12,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `staff_advances`
--

CREATE TABLE `staff_advances` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `adv_no` varchar(30) NOT NULL,
  `employee_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `installment` decimal(12,2) NOT NULL,
  `balance` decimal(12,2) NOT NULL,
  `issued_on` date NOT NULL,
  `account_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `status` varchar(10) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `stock_adjustments`
--

CREATE TABLE `stock_adjustments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `adj_no` varchar(30) NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `reason` varchar(20) NOT NULL,
  `mode` varchar(10) NOT NULL,
  `notes` varchar(500) DEFAULT NULL,
  `value_impact` decimal(14,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stock_adjustments`
--

INSERT INTO `stock_adjustments` (`id`, `adj_no`, `branch_id`, `user_id`, `reason`, `mode`, `notes`, `value_impact`, `created_at`, `updated_at`) VALUES
(1, 'ADJ-000001', 3, 1, 'other', 'count', NULL, -10920.00, '2026-12-27 23:29:45', '2026-12-27 23:29:45');

-- --------------------------------------------------------

--
-- Table structure for table `stock_adjustment_items`
--

CREATE TABLE `stock_adjustment_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `stock_adjustment_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `product_name` varchar(150) NOT NULL,
  `strength` varchar(50) DEFAULT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date DEFAULT NULL,
  `qty_before` int(11) NOT NULL,
  `qty_after` int(11) NOT NULL,
  `qty_diff` int(11) NOT NULL,
  `cost_price` decimal(12,2) NOT NULL DEFAULT 0.00,
  `note` varchar(150) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stock_adjustment_items`
--

INSERT INTO `stock_adjustment_items` (`id`, `stock_adjustment_id`, `product_id`, `batch_id`, `product_name`, `strength`, `batch_no`, `expiry_date`, `qty_before`, `qty_after`, `qty_diff`, `cost_price`, `note`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 28, 'Metformin', '500mg', '654321321', '2027-01-19', 991, 900, -91, 120.00, NULL, '2026-12-27 23:29:45', '2026-12-27 23:29:45');

-- --------------------------------------------------------

--
-- Table structure for table `stock_movements`
--

CREATE TABLE `stock_movements` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `batch_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED NOT NULL,
  `type` varchar(30) NOT NULL,
  `qty` int(11) NOT NULL,
  `ref_type` varchar(30) DEFAULT NULL,
  `ref_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stock_movements`
--

INSERT INTO `stock_movements` (`id`, `product_id`, `batch_id`, `branch_id`, `type`, `qty`, `ref_type`, `ref_id`, `user_id`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 2, 'purchase', 100, 'purchase', 1, 1, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(2, 2, 2, 2, 'purchase', 500, 'purchase', 1, 1, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(3, 3, 3, 2, 'purchase', 1000, 'purchase', 1, 1, '2026-11-27 22:51:58', '2026-11-27 22:51:58'),
(4, 1, 1, 2, 'sale', -1, 'sale', 1, 1, '2026-11-27 22:55:37', '2026-11-27 22:55:37'),
(5, 3, 3, 2, 'sale', -3, 'sale', 1, 1, '2026-11-27 22:55:37', '2026-11-27 22:55:37'),
(6, 1, 1, 2, 'sale', -1, 'sale', 2, 1, '2026-11-27 23:44:54', '2026-11-27 23:44:54'),
(7, 4, 4, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(8, 5, 5, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(9, 6, 6, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(10, 7, 7, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(11, 8, 8, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(12, 9, 9, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(13, 10, 10, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(14, 11, 11, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(15, 12, 12, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(16, 13, 13, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(17, 14, 14, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(18, 15, 15, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(19, 16, 16, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(20, 17, 17, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(21, 18, 18, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(22, 19, 19, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(23, 20, 20, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(24, 21, 21, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(25, 22, 22, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(26, 23, 23, 2, 'purchase', 100, 'purchase', 2, 1, '2026-11-28 01:07:16', '2026-11-28 01:07:16'),
(27, 1, 1, 2, 'transfer_out', -20, 'tgn', 1, 1, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(28, 5, 5, 2, 'transfer_out', -10, 'tgn', 1, 1, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(29, 9, 9, 2, 'transfer_out', -10, 'tgn', 1, 1, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(30, 11, 11, 2, 'transfer_out', -10, 'tgn', 1, 1, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(31, 1, 24, 1, 'transfer_in', 20, 'tgn', 1, 1, '2026-11-28 01:19:05', '2026-11-28 01:19:05'),
(32, 5, 25, 1, 'transfer_in', 10, 'tgn', 1, 1, '2026-11-28 01:19:05', '2026-11-28 01:19:05'),
(33, 9, 26, 1, 'transfer_in', 10, 'tgn', 1, 1, '2026-11-28 01:19:05', '2026-11-28 01:19:05'),
(34, 11, 27, 1, 'transfer_in', 10, 'tgn', 1, 1, '2026-11-28 01:19:05', '2026-11-28 01:19:05'),
(35, 5, 25, 1, 'sale', -10, 'sale', 3, 1, '2026-11-28 01:20:38', '2026-11-28 01:20:38'),
(36, 11, 27, 1, 'sale', -10, 'sale', 3, 1, '2026-11-28 01:20:38', '2026-11-28 01:20:38'),
(37, 1, 24, 1, 'sale', -10, 'sale', 3, 1, '2026-11-28 01:20:38', '2026-11-28 01:20:38'),
(38, 1, 24, 1, 'sale', -10, 'sale', 4, 3, '2026-11-28 01:29:40', '2026-11-28 01:29:40'),
(39, 9, 26, 1, 'sale', -10, 'sale', 4, 3, '2026-11-28 01:29:40', '2026-11-28 01:29:40'),
(40, 5, 5, 2, 'transfer_out', -1, 'tgn', 2, 1, '2026-11-28 10:11:33', '2026-11-28 10:11:33'),
(41, 5, 25, 1, 'transfer_in', 1, 'tgn', 2, 1, '2026-11-28 10:12:22', '2026-11-28 10:12:22'),
(42, 1, 1, 2, 'sale', -11, 'sale', 5, 1, '2026-11-28 10:21:30', '2026-11-28 10:21:30'),
(43, 2, 2, 2, 'sale', -11, 'sale', 5, 1, '2026-11-28 10:21:30', '2026-11-28 10:21:30'),
(44, 3, 3, 2, 'sale', -10, 'sale', 5, 1, '2026-11-28 10:21:30', '2026-11-28 10:21:30'),
(45, 17, 17, 2, 'sale', -10, 'sale', 6, 1, '2026-11-30 03:26:29', '2026-11-30 03:26:29'),
(46, 5, 5, 2, 'sale', -1, 'sale', 6, 1, '2026-11-30 03:26:29', '2026-11-30 03:26:29'),
(47, 6, 6, 2, 'sale', -15, 'sale', 6, 1, '2026-11-30 03:26:29', '2026-11-30 03:26:29'),
(48, 1, 28, 3, 'purchase', 1500, 'purchase', 3, 1, '2026-11-30 23:21:07', '2026-11-30 23:21:07'),
(49, 1, 29, 3, 'purchase', 1500, 'purchase', 4, 1, '2026-11-30 23:33:39', '2026-11-30 23:33:39'),
(50, 1, 28, 3, 'transfer_out', -500, 'tgn', 3, 1, '2026-11-30 23:34:20', '2026-11-30 23:34:20'),
(51, 1, 30, 4, 'transfer_in', 500, 'tgn', 3, 1, '2026-11-30 23:34:51', '2026-11-30 23:34:51'),
(52, 1, 28, 3, 'sale', -1, 'sale', 7, 1, '2026-12-01 05:54:19', '2026-12-01 05:54:19'),
(53, 1, 29, 3, 'sale', -1, 'sale', 8, 1, '2026-12-01 05:58:50', '2026-12-01 05:58:50'),
(54, 1, 29, 3, 'sale', -1, 'sale', 9, 1, '2026-12-01 06:00:45', '2026-12-01 06:00:45'),
(55, 1, 28, 3, 'sale', -1, 'sale', 10, 1, '2026-12-01 22:39:01', '2026-12-01 22:39:01'),
(56, 1, 29, 3, 'sale', -1, 'sale', 11, 1, '2026-12-01 22:39:37', '2026-12-01 22:39:37'),
(57, 17, 31, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(58, 17, 32, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(59, 23, 33, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(60, 6, 34, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(61, 3, 35, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(62, 16, 36, 3, 'purchase', 50, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(63, 21, 37, 3, 'purchase', 200, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(64, 12, 38, 3, 'purchase', 1500, 'purchase', 5, 1, '2026-12-01 23:00:56', '2026-12-01 23:00:56'),
(65, 1, 28, 3, 'sale', -4, 'sale', 12, 1, '2026-12-03 06:00:21', '2026-12-03 06:00:21'),
(66, 1, 28, 3, 'sale', -3, 'sale', 13, 1, '2026-12-05 04:57:42', '2026-12-05 04:57:42'),
(67, 1, 30, 4, 'transfer_out', -1, 'tgn', 4, 1, '2026-12-05 05:00:48', '2026-12-05 05:00:48'),
(68, 1, 39, 1, 'transfer_in', 1, 'tgn', 4, 1, '2026-12-05 05:31:19', '2026-12-05 05:31:19'),
(69, 1, 28, 3, 'adjustment', -91, 'adjustment', 1, 1, '2026-12-27 23:29:45', '2026-12-27 23:29:45');

-- --------------------------------------------------------

--
-- Table structure for table `stock_requests`
--

CREATE TABLE `stock_requests` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `request_no` varchar(30) NOT NULL,
  `from_branch_id` bigint(20) UNSIGNED NOT NULL,
  `to_branch_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(12) NOT NULL DEFAULT 'pending',
  `notes` varchar(500) DEFAULT NULL,
  `reject_reason` varchar(500) DEFAULT NULL,
  `transfer_note_id` bigint(20) UNSIGNED DEFAULT NULL,
  `requested_by` bigint(20) UNSIGNED DEFAULT NULL,
  `resolved_by` bigint(20) UNSIGNED DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stock_requests`
--

INSERT INTO `stock_requests` (`id`, `request_no`, `from_branch_id`, `to_branch_id`, `status`, `notes`, `reject_reason`, `transfer_note_id`, `requested_by`, `resolved_by`, `resolved_at`, `created_at`, `updated_at`) VALUES
(1, 'REQ-000001', 1, 2, 'sent', NULL, NULL, 2, 1, 1, '2026-11-28 10:11:33', '2026-11-28 10:10:38', '2026-11-28 10:11:33'),
(2, 'REQ-000002', 1, 4, 'sent', 'dfgdg', NULL, 4, 1, 1, '2026-12-05 05:00:48', '2026-12-05 04:59:58', '2026-12-05 05:00:48');

-- --------------------------------------------------------

--
-- Table structure for table `stock_request_items`
--

CREATE TABLE `stock_request_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `stock_request_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `qty_requested` int(11) NOT NULL,
  `qty_sent` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stock_request_items`
--

INSERT INTO `stock_request_items` (`id`, `stock_request_id`, `product_id`, `qty_requested`, `qty_sent`, `created_at`, `updated_at`) VALUES
(1, 1, 5, 1, 1, '2026-11-28 10:10:38', '2026-11-28 10:11:33'),
(2, 2, 1, 1, 1, '2026-12-05 04:59:59', '2026-12-05 05:00:48');

-- --------------------------------------------------------

--
-- Table structure for table `strengths`
--

CREATE TABLE `strengths` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(30) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `strengths`
--

INSERT INTO `strengths` (`id`, `name`, `created_at`, `updated_at`) VALUES
(1, '5mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(2, '10mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(3, '20mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(4, '25mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(5, '50mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(6, '100mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(7, '125mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(8, '250mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(9, '500mg', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(10, '1g', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(11, '5ml', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(12, '10ml', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(13, '25ml', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(14, '50ml', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(15, '100ml', '2026-11-26 05:36:41', '2026-11-26 05:36:41'),
(16, '1l', '2026-11-26 05:36:41', '2026-11-26 05:36:41');

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `bank_name` varchar(100) DEFAULT NULL,
  `bank_branch` varchar(100) DEFAULT NULL,
  `account_name` varchar(150) DEFAULT NULL,
  `account_no` varchar(50) DEFAULT NULL,
  `payment_type` varchar(10) NOT NULL DEFAULT 'cash',
  `credit_period_days` smallint(5) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `suppliers`
--

INSERT INTO `suppliers` (`id`, `name`, `phone`, `email`, `address`, `is_active`, `created_at`, `updated_at`, `bank_name`, `bank_branch`, `account_name`, `account_no`, `payment_type`, `credit_period_days`) VALUES
(1, 'hemaz', '0713766312', 'hemas@gmail.com', 'NO:34/12, main road, maharagama', 1, '2026-11-26 01:43:15', '2026-11-26 01:43:26', NULL, NULL, NULL, NULL, 'cash', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `supplier_payments`
--

CREATE TABLE `supplier_payments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `payment_no` varchar(30) NOT NULL,
  `supplier_id` bigint(20) UNSIGNED NOT NULL,
  `account_id` bigint(20) UNSIGNED NOT NULL,
  `branch_id` bigint(20) UNSIGNED DEFAULT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `amount` decimal(14,2) NOT NULL,
  `method` varchar(10) NOT NULL,
  `reference` varchar(60) DEFAULT NULL,
  `notes` varchar(255) DEFAULT NULL,
  `paid_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supplier_payment_items`
--

CREATE TABLE `supplier_payment_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `supplier_payment_id` bigint(20) UNSIGNED NOT NULL,
  `purchase_id` bigint(20) UNSIGNED NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_jobs`
--

CREATE TABLE `support_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(255) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `company` varchar(255) NOT NULL,
  `location` varchar(255) NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `contact` varchar(255) NOT NULL,
  `message` text DEFAULT NULL,
  `voice_path` varchar(255) DEFAULT NULL,
  `voice_seconds` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `status` varchar(255) NOT NULL DEFAULT 'Open',
  `resolved_at` timestamp NULL DEFAULT NULL,
  `rating` tinyint(3) UNSIGNED DEFAULT NULL,
  `feedback_comment` text DEFAULT NULL,
  `feedback_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_tickets`
--

CREATE TABLE `support_tickets` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `remote_ref` bigint(20) UNSIGNED DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED NOT NULL,
  `location_id` bigint(20) UNSIGNED DEFAULT NULL,
  `message` text DEFAULT NULL,
  `has_audio` tinyint(1) NOT NULL DEFAULT 0,
  `status` varchar(20) NOT NULL DEFAULT 'open',
  `rating` tinyint(3) UNSIGNED DEFAULT NULL,
  `feedback` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `support_tickets`
--

INSERT INTO `support_tickets` (`id`, `remote_ref`, `created_by`, `location_id`, `message`, `has_audio`, `status`, `rating`, `feedback`, `created_at`, `updated_at`) VALUES
(1, 8, 1, 3, NULL, 1, 'resolved', 5, 'hjhkk', '2026-12-28 05:50:33', '2026-12-28 06:12:44');

-- --------------------------------------------------------

--
-- Table structure for table `transfer_notes`
--

CREATE TABLE `transfer_notes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tgn_no` varchar(30) NOT NULL,
  `from_branch_id` bigint(20) UNSIGNED NOT NULL,
  `to_branch_id` bigint(20) UNSIGNED NOT NULL,
  `status` varchar(15) NOT NULL DEFAULT 'pending',
  `notes` varchar(500) DEFAULT NULL,
  `reject_reason` varchar(500) DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL,
  `resolved_by` bigint(20) UNSIGNED DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `kind` varchar(10) NOT NULL DEFAULT 'tgn'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `transfer_notes`
--

INSERT INTO `transfer_notes` (`id`, `tgn_no`, `from_branch_id`, `to_branch_id`, `status`, `notes`, `reject_reason`, `created_by`, `resolved_by`, `resolved_at`, `created_at`, `updated_at`, `kind`) VALUES
(1, 'TGN-000001', 2, 1, 'accepted', NULL, NULL, 1, 1, '2026-11-28 01:19:05', '2026-11-28 01:18:39', '2026-11-28 01:19:05', 'tgn'),
(2, 'TGN-000002', 2, 1, 'accepted', 'Stock request REQ-000001.', NULL, 1, 1, '2026-11-28 10:12:22', '2026-11-28 10:11:33', '2026-11-28 10:12:22', 'tgn'),
(3, 'TGN-000003', 3, 4, 'accepted', NULL, NULL, 1, 1, '2026-11-30 23:34:51', '2026-11-30 23:34:20', '2026-11-30 23:34:51', 'tgn'),
(4, 'ITR-000004', 4, 1, 'accepted', 'Stock request REQ-000002.', NULL, 1, 1, '2026-12-05 05:31:19', '2026-12-05 05:00:48', '2026-12-05 05:31:19', 'item');

-- --------------------------------------------------------

--
-- Table structure for table `transfer_note_items`
--

CREATE TABLE `transfer_note_items` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `transfer_note_id` bigint(20) UNSIGNED NOT NULL,
  `product_id` bigint(20) UNSIGNED NOT NULL,
  `source_batch_id` bigint(20) UNSIGNED NOT NULL,
  `batch_no` varchar(50) NOT NULL,
  `expiry_date` date NOT NULL,
  `qty` int(11) NOT NULL,
  `cost_price` decimal(12,2) NOT NULL,
  `selling_price` decimal(12,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `transfer_note_items`
--

INSERT INTO `transfer_note_items` (`id`, `transfer_note_id`, `product_id`, `source_batch_id`, `batch_no`, `expiry_date`, `qty`, `cost_price`, `selling_price`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 1, '1', '2026-12-24', 20, 120.00, 160.00, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(2, 1, 5, 5, 'DEMO-MED002', '2027-11-28', 10, 15.00, 20.00, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(3, 1, 9, 9, 'DEMO-MED006', '2027-11-28', 10, 5.00, 8.00, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(4, 1, 11, 11, 'DEMO-MED008', '2027-11-28', 10, 4.00, 7.00, '2026-11-28 01:18:39', '2026-11-28 01:18:39'),
(5, 2, 5, 5, 'DEMO-MED002', '2027-11-28', 1, 15.00, 20.00, '2026-11-28 10:11:33', '2026-11-28 10:11:33'),
(6, 3, 1, 28, '654321321', '2027-01-19', 500, 120.00, 160.00, '2026-11-30 23:34:20', '2026-11-30 23:34:20'),
(7, 4, 1, 30, '654321321', '2027-01-19', 1, 120.00, 160.00, '2026-12-05 05:00:48', '2026-12-05 05:00:48');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `username` varchar(50) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `default_branch_id` bigint(20) UNSIGNED DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `username`, `email`, `email_verified_at`, `password`, `remember_token`, `created_at`, `updated_at`, `phone`, `default_branch_id`, `is_active`) VALUES
(1, 'Koshala Viraj', 'koshala', 'koshala@dkpharmacy.lk', NULL, '$2y$12$jwTLpNJjh4WfM5h8jZWNjOHPCAWIz47HNAROXiS0p9RoZ09sutb.6', NULL, '2026-11-26 01:37:45', '2026-11-26 01:37:45', NULL, 1, 1),
(2, 'koshala', 'viraj', 'koshala@gmail.com', NULL, '$2y$12$C8LPav0.JA7MNUyUUfFD9ukEZfQcj.gLhtY6oFv.ZwECSs6XETIjC', NULL, '2026-11-27 04:18:22', '2026-11-27 04:18:22', '0772947665', NULL, 1),
(3, 'Akila', 'Deshi', 'akilajayarathna@gmail.com', NULL, '$2y$12$NjVcK4Ab.wiX4c3wipz9oebP5FCt0.BOwekcil3DSAZf1n9vkoD0y', NULL, '2026-11-28 01:28:37', '2026-11-28 01:28:37', NULL, 1, 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accounts`
--
ALTER TABLE `accounts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `accounts_branch_id_foreign` (`branch_id`);

--
-- Indexes for table `account_transactions`
--
ALTER TABLE `account_transactions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `account_transactions_account_id_id_index` (`account_id`,`id`),
  ADD KEY `account_transactions_txn_date_index` (`txn_date`),
  ADD KEY `account_transactions_branch_id_foreign` (`branch_id`),
  ADD KEY `account_transactions_user_id_foreign` (`user_id`);

--
-- Indexes for table `attendances`
--
ALTER TABLE `attendances`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `attendances_employee_id_att_date_unique` (`employee_id`,`att_date`),
  ADD KEY `attendances_att_date_index` (`att_date`),
  ADD KEY `attendances_marked_by_foreign` (`marked_by`);

--
-- Indexes for table `branches`
--
ALTER TABLE `branches`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `branches_code_unique` (`code`),
  ADD KEY `branches_warehouse_id_foreign` (`warehouse_id`);

--
-- Indexes for table `branch_notifications`
--
ALTER TABLE `branch_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `branch_notifications_branch_id_created_at_index` (`branch_id`,`created_at`),
  ADD KEY `branch_notifications_created_by_foreign` (`created_by`);

--
-- Indexes for table `branch_notification_reads`
--
ALTER TABLE `branch_notification_reads`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `branch_notification_reads_notification_id_user_id_unique` (`notification_id`,`user_id`),
  ADD KEY `branch_notification_reads_user_id_foreign` (`user_id`);

--
-- Indexes for table `branch_user`
--
ALTER TABLE `branch_user`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `branch_user_branch_id_user_id_unique` (`branch_id`,`user_id`),
  ADD KEY `branch_user_user_id_foreign` (`user_id`);

--
-- Indexes for table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`),
  ADD KEY `cache_expiration_index` (`expiration`);

--
-- Indexes for table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`),
  ADD KEY `cache_locks_expiration_index` (`expiration`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `categories_name_unique` (`name`);

--
-- Indexes for table `companies`
--
ALTER TABLE `companies`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `company_locations`
--
ALTER TABLE `company_locations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `company_locations_company_profile_id_foreign` (`company_profile_id`);

--
-- Indexes for table `company_profiles`
--
ALTER TABLE `company_profiles`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `customers_code_unique` (`code`),
  ADD KEY `customers_phone_index` (`phone`);

--
-- Indexes for table `customer_ledger`
--
ALTER TABLE `customer_ledger`
  ADD PRIMARY KEY (`id`),
  ADD KEY `customer_ledger_customer_id_id_index` (`customer_id`,`id`),
  ADD KEY `customer_ledger_branch_id_foreign` (`branch_id`),
  ADD KEY `customer_ledger_user_id_foreign` (`user_id`);

--
-- Indexes for table `customer_payments`
--
ALTER TABLE `customer_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `customer_payments_receipt_no_unique` (`receipt_no`),
  ADD KEY `customer_payments_customer_id_foreign` (`customer_id`),
  ADD KEY `customer_payments_branch_id_foreign` (`branch_id`),
  ADD KEY `customer_payments_user_id_foreign` (`user_id`);

--
-- Indexes for table `day_ends`
--
ALTER TABLE `day_ends`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `day_ends_close_no_unique` (`close_no`),
  ADD KEY `day_ends_branch_id_id_index` (`branch_id`,`id`),
  ADD KEY `day_ends_closed_by_foreign` (`closed_by`),
  ADD KEY `day_ends_cash_account_id_foreign` (`cash_account_id`),
  ADD KEY `day_ends_bank_account_id_foreign` (`bank_account_id`);

--
-- Indexes for table `dist_dispatch_items`
--
ALTER TABLE `dist_dispatch_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `dist_dispatch_items_dist_order_id_foreign` (`dist_order_id`),
  ADD KEY `dist_dispatch_items_dist_order_item_id_foreign` (`dist_order_item_id`),
  ADD KEY `dist_dispatch_items_product_id_foreign` (`product_id`),
  ADD KEY `dist_dispatch_items_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `dist_orders`
--
ALTER TABLE `dist_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `dist_orders_order_no_unique` (`order_no`),
  ADD UNIQUE KEY `dist_orders_invoice_no_unique` (`invoice_no`),
  ADD KEY `dist_orders_branch_id_status_index` (`branch_id`,`status`),
  ADD KEY `dist_orders_customer_id_index` (`customer_id`),
  ADD KEY `dist_orders_created_by_foreign` (`created_by`),
  ADD KEY `dist_orders_route_id_foreign` (`route_id`),
  ADD KEY `dist_orders_vehicle_id_foreign` (`vehicle_id`);

--
-- Indexes for table `dist_order_items`
--
ALTER TABLE `dist_order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `dist_order_items_dist_order_id_foreign` (`dist_order_id`),
  ADD KEY `dist_order_items_product_id_foreign` (`product_id`);

--
-- Indexes for table `dist_routes`
--
ALTER TABLE `dist_routes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `dist_routes_name_unique` (`name`);

--
-- Indexes for table `dist_vehicles`
--
ALTER TABLE `dist_vehicles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `dist_vehicles_reg_no_unique` (`reg_no`);

--
-- Indexes for table `employees`
--
ALTER TABLE `employees`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `employees_code_unique` (`code`),
  ADD UNIQUE KEY `employees_user_id_unique` (`user_id`),
  ADD KEY `employees_branch_id_is_active_index` (`branch_id`,`is_active`);

--
-- Indexes for table `expenses`
--
ALTER TABLE `expenses`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `expenses_exp_no_unique` (`exp_no`),
  ADD KEY `expenses_branch_id_expense_date_index` (`branch_id`,`expense_date`),
  ADD KEY `expenses_category_id_foreign` (`category_id`),
  ADD KEY `expenses_account_id_foreign` (`account_id`),
  ADD KEY `expenses_user_id_foreign` (`user_id`);

--
-- Indexes for table `expense_categories`
--
ALTER TABLE `expense_categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `expense_categories_name_unique` (`name`);

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`),
  ADD KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`);

--
-- Indexes for table `held_sales`
--
ALTER TABLE `held_sales`
  ADD PRIMARY KEY (`id`),
  ADD KEY `held_sales_branch_id_index` (`branch_id`),
  ADD KEY `held_sales_user_id_foreign` (`user_id`),
  ADD KEY `held_sales_terminal_id_foreign` (`terminal_id`);

--
-- Indexes for table `inventory_tables`
--
ALTER TABLE `inventory_tables`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Indexes for table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `model_has_permissions`
--
ALTER TABLE `model_has_permissions`
  ADD PRIMARY KEY (`permission_id`,`model_id`,`model_type`),
  ADD KEY `model_has_permissions_model_id_model_type_index` (`model_id`,`model_type`);

--
-- Indexes for table `model_has_roles`
--
ALTER TABLE `model_has_roles`
  ADD PRIMARY KEY (`role_id`,`model_id`,`model_type`),
  ADD KEY `model_has_roles_model_id_model_type_index` (`model_id`,`model_type`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `payroll_lines`
--
ALTER TABLE `payroll_lines`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payroll_lines_payroll_run_id_employee_id_unique` (`payroll_run_id`,`employee_id`),
  ADD KEY `payroll_lines_employee_id_foreign` (`employee_id`);

--
-- Indexes for table `payroll_runs`
--
ALTER TABLE `payroll_runs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payroll_runs_branch_id_month_unique` (`branch_id`,`month`),
  ADD UNIQUE KEY `payroll_runs_run_no_unique` (`run_no`),
  ADD KEY `payroll_runs_created_by_foreign` (`created_by`),
  ADD KEY `payroll_runs_pay_account_id_foreign` (`pay_account_id`),
  ADD KEY `payroll_runs_remit_account_id_foreign` (`remit_account_id`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `permissions_name_guard_name_unique` (`name`,`guard_name`);

--
-- Indexes for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  ADD KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  ADD KEY `personal_access_tokens_expires_at_index` (`expires_at`);

--
-- Indexes for table `pos_drafts`
--
ALTER TABLE `pos_drafts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `pos_drafts_branch_id_user_id_unique` (`branch_id`,`user_id`),
  ADD KEY `pos_drafts_user_id_foreign` (`user_id`),
  ADD KEY `pos_drafts_terminal_id_foreign` (`terminal_id`);

--
-- Indexes for table `pos_terminals`
--
ALTER TABLE `pos_terminals`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `pos_terminals_branch_id_code_unique` (`branch_id`,`code`);

--
-- Indexes for table `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `prescriptions_rx_no_unique` (`rx_no`),
  ADD KEY `prescriptions_branch_id_status_index` (`branch_id`,`status`),
  ADD KEY `prescriptions_uploaded_by_foreign` (`uploaded_by`),
  ADD KEY `prescriptions_verified_by_foreign` (`verified_by`),
  ADD KEY `prescriptions_sale_id_foreign` (`sale_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `products_code_unique` (`code`),
  ADD KEY `products_category_id_foreign` (`category_id`),
  ADD KEY `products_barcode_index` (`barcode`);

--
-- Indexes for table `product_batches`
--
ALTER TABLE `product_batches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `product_batches_product_id_foreign` (`product_id`),
  ADD KEY `product_batches_branch_id_product_id_expiry_date_index` (`branch_id`,`product_id`,`expiry_date`);

--
-- Indexes for table `purchases`
--
ALTER TABLE `purchases`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `purchases_grn_no_unique` (`grn_no`),
  ADD KEY `purchases_branch_id_foreign` (`branch_id`),
  ADD KEY `purchases_supplier_id_foreign` (`supplier_id`),
  ADD KEY `purchases_created_by_foreign` (`created_by`);

--
-- Indexes for table `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `purchase_items_purchase_id_foreign` (`purchase_id`),
  ADD KEY `purchase_items_product_id_foreign` (`product_id`),
  ADD KEY `purchase_items_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `roles_name_guard_name_unique` (`name`,`guard_name`);

--
-- Indexes for table `role_has_permissions`
--
ALTER TABLE `role_has_permissions`
  ADD PRIMARY KEY (`permission_id`,`role_id`),
  ADD KEY `role_has_permissions_role_id_foreign` (`role_id`);

--
-- Indexes for table `sales`
--
ALTER TABLE `sales`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sales_invoice_no_unique` (`invoice_no`),
  ADD KEY `sales_branch_id_created_at_index` (`branch_id`,`created_at`),
  ADD KEY `sales_user_id_foreign` (`user_id`),
  ADD KEY `sales_voided_by_foreign` (`voided_by`),
  ADD KEY `sales_terminal_id_created_at_index` (`terminal_id`,`created_at`),
  ADD KEY `sales_customer_id_index` (`customer_id`);

--
-- Indexes for table `sale_items`
--
ALTER TABLE `sale_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sale_items_sale_id_foreign` (`sale_id`),
  ADD KEY `sale_items_product_id_foreign` (`product_id`),
  ADD KEY `sale_items_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `sale_returns`
--
ALTER TABLE `sale_returns`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sale_returns_return_no_unique` (`return_no`),
  ADD KEY `sale_returns_sale_id_foreign` (`sale_id`),
  ADD KEY `sale_returns_branch_id_foreign` (`branch_id`),
  ADD KEY `sale_returns_user_id_foreign` (`user_id`);

--
-- Indexes for table `sale_return_items`
--
ALTER TABLE `sale_return_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sale_return_items_sale_return_id_foreign` (`sale_return_id`),
  ADD KEY `sale_return_items_sale_item_id_foreign` (`sale_item_id`),
  ADD KEY `sale_return_items_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Indexes for table `staff_advances`
--
ALTER TABLE `staff_advances`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `staff_advances_adv_no_unique` (`adv_no`),
  ADD KEY `staff_advances_employee_id_status_index` (`employee_id`,`status`),
  ADD KEY `staff_advances_branch_id_foreign` (`branch_id`),
  ADD KEY `staff_advances_account_id_foreign` (`account_id`),
  ADD KEY `staff_advances_user_id_foreign` (`user_id`);

--
-- Indexes for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `stock_adjustments_adj_no_unique` (`adj_no`),
  ADD KEY `stock_adjustments_branch_id_created_at_index` (`branch_id`,`created_at`),
  ADD KEY `stock_adjustments_user_id_foreign` (`user_id`);

--
-- Indexes for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `stock_adjustment_items_stock_adjustment_id_foreign` (`stock_adjustment_id`),
  ADD KEY `stock_adjustment_items_product_id_foreign` (`product_id`),
  ADD KEY `stock_adjustment_items_batch_id_foreign` (`batch_id`);

--
-- Indexes for table `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `stock_movements_product_id_foreign` (`product_id`),
  ADD KEY `stock_movements_batch_id_foreign` (`batch_id`),
  ADD KEY `stock_movements_branch_id_foreign` (`branch_id`),
  ADD KEY `stock_movements_user_id_foreign` (`user_id`);

--
-- Indexes for table `stock_requests`
--
ALTER TABLE `stock_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `stock_requests_request_no_unique` (`request_no`),
  ADD KEY `stock_requests_to_branch_id_status_index` (`to_branch_id`,`status`),
  ADD KEY `stock_requests_from_branch_id_status_index` (`from_branch_id`,`status`),
  ADD KEY `stock_requests_transfer_note_id_foreign` (`transfer_note_id`),
  ADD KEY `stock_requests_requested_by_foreign` (`requested_by`),
  ADD KEY `stock_requests_resolved_by_foreign` (`resolved_by`);

--
-- Indexes for table `stock_request_items`
--
ALTER TABLE `stock_request_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `stock_request_items_stock_request_id_foreign` (`stock_request_id`),
  ADD KEY `stock_request_items_product_id_foreign` (`product_id`);

--
-- Indexes for table `strengths`
--
ALTER TABLE `strengths`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `strengths_name_unique` (`name`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `supplier_payments_payment_no_unique` (`payment_no`),
  ADD KEY `supplier_payments_supplier_id_foreign` (`supplier_id`),
  ADD KEY `supplier_payments_account_id_foreign` (`account_id`),
  ADD KEY `supplier_payments_branch_id_foreign` (`branch_id`),
  ADD KEY `supplier_payments_user_id_foreign` (`user_id`);

--
-- Indexes for table `supplier_payment_items`
--
ALTER TABLE `supplier_payment_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `supplier_payment_items_supplier_payment_id_foreign` (`supplier_payment_id`),
  ADD KEY `supplier_payment_items_purchase_id_foreign` (`purchase_id`);

--
-- Indexes for table `support_jobs`
--
ALTER TABLE `support_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `support_jobs_code_unique` (`code`),
  ADD KEY `support_jobs_user_id_status_index` (`user_id`,`status`);

--
-- Indexes for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD PRIMARY KEY (`id`),
  ADD KEY `support_tickets_created_by_status_index` (`created_by`,`status`),
  ADD KEY `support_tickets_location_id_foreign` (`location_id`),
  ADD KEY `support_tickets_remote_ref_index` (`remote_ref`);

--
-- Indexes for table `transfer_notes`
--
ALTER TABLE `transfer_notes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transfer_notes_tgn_no_unique` (`tgn_no`),
  ADD KEY `transfer_notes_from_branch_id_foreign` (`from_branch_id`),
  ADD KEY `transfer_notes_to_branch_id_foreign` (`to_branch_id`),
  ADD KEY `transfer_notes_created_by_foreign` (`created_by`),
  ADD KEY `transfer_notes_resolved_by_foreign` (`resolved_by`);

--
-- Indexes for table `transfer_note_items`
--
ALTER TABLE `transfer_note_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `transfer_note_items_transfer_note_id_foreign` (`transfer_note_id`),
  ADD KEY `transfer_note_items_product_id_foreign` (`product_id`),
  ADD KEY `transfer_note_items_source_batch_id_foreign` (`source_batch_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`),
  ADD UNIQUE KEY `users_username_unique` (`username`),
  ADD KEY `users_default_branch_id_foreign` (`default_branch_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `accounts`
--
ALTER TABLE `accounts`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `account_transactions`
--
ALTER TABLE `account_transactions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendances`
--
ALTER TABLE `attendances`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `branches`
--
ALTER TABLE `branches`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `branch_notifications`
--
ALTER TABLE `branch_notifications`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `branch_notification_reads`
--
ALTER TABLE `branch_notification_reads`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `branch_user`
--
ALTER TABLE `branch_user`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `companies`
--
ALTER TABLE `companies`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `company_locations`
--
ALTER TABLE `company_locations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `company_profiles`
--
ALTER TABLE `company_profiles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `customer_ledger`
--
ALTER TABLE `customer_ledger`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `customer_payments`
--
ALTER TABLE `customer_payments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `day_ends`
--
ALTER TABLE `day_ends`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dist_dispatch_items`
--
ALTER TABLE `dist_dispatch_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dist_orders`
--
ALTER TABLE `dist_orders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dist_order_items`
--
ALTER TABLE `dist_order_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dist_routes`
--
ALTER TABLE `dist_routes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `dist_vehicles`
--
ALTER TABLE `dist_vehicles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `employees`
--
ALTER TABLE `employees`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `expenses`
--
ALTER TABLE `expenses`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `expense_categories`
--
ALTER TABLE `expense_categories`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `held_sales`
--
ALTER TABLE `held_sales`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `inventory_tables`
--
ALTER TABLE `inventory_tables`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=30;

--
-- AUTO_INCREMENT for table `payroll_lines`
--
ALTER TABLE `payroll_lines`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `payroll_runs`
--
ALTER TABLE `payroll_runs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=98;

--
-- AUTO_INCREMENT for table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `pos_drafts`
--
ALTER TABLE `pos_drafts`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `pos_terminals`
--
ALTER TABLE `pos_terminals`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `prescriptions`
--
ALTER TABLE `prescriptions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `product_batches`
--
ALTER TABLE `product_batches`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT for table `purchases`
--
ALTER TABLE `purchases`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `purchase_items`
--
ALTER TABLE `purchase_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=34;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `sales`
--
ALTER TABLE `sales`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `sale_items`
--
ALTER TABLE `sale_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT for table `sale_returns`
--
ALTER TABLE `sale_returns`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `sale_return_items`
--
ALTER TABLE `sale_return_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `staff_advances`
--
ALTER TABLE `staff_advances`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `stock_movements`
--
ALTER TABLE `stock_movements`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=70;

--
-- AUTO_INCREMENT for table `stock_requests`
--
ALTER TABLE `stock_requests`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `stock_request_items`
--
ALTER TABLE `stock_request_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `strengths`
--
ALTER TABLE `strengths`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `suppliers`
--
ALTER TABLE `suppliers`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supplier_payment_items`
--
ALTER TABLE `supplier_payment_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_jobs`
--
ALTER TABLE `support_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `support_tickets`
--
ALTER TABLE `support_tickets`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `transfer_notes`
--
ALTER TABLE `transfer_notes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `transfer_note_items`
--
ALTER TABLE `transfer_note_items`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `accounts`
--
ALTER TABLE `accounts`
  ADD CONSTRAINT `accounts_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `account_transactions`
--
ALTER TABLE `account_transactions`
  ADD CONSTRAINT `account_transactions_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `account_transactions_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `account_transactions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `attendances`
--
ALTER TABLE `attendances`
  ADD CONSTRAINT `attendances_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `attendances_marked_by_foreign` FOREIGN KEY (`marked_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `branches`
--
ALTER TABLE `branches`
  ADD CONSTRAINT `branches_warehouse_id_foreign` FOREIGN KEY (`warehouse_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `branch_notifications`
--
ALTER TABLE `branch_notifications`
  ADD CONSTRAINT `branch_notifications_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `branch_notifications_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `branch_notification_reads`
--
ALTER TABLE `branch_notification_reads`
  ADD CONSTRAINT `branch_notification_reads_notification_id_foreign` FOREIGN KEY (`notification_id`) REFERENCES `branch_notifications` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `branch_notification_reads_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `branch_user`
--
ALTER TABLE `branch_user`
  ADD CONSTRAINT `branch_user_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `branch_user_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `company_locations`
--
ALTER TABLE `company_locations`
  ADD CONSTRAINT `company_locations_company_profile_id_foreign` FOREIGN KEY (`company_profile_id`) REFERENCES `company_profiles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `customer_ledger`
--
ALTER TABLE `customer_ledger`
  ADD CONSTRAINT `customer_ledger_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `customer_ledger_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `customer_ledger_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `customer_payments`
--
ALTER TABLE `customer_payments`
  ADD CONSTRAINT `customer_payments_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `customer_payments_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `customer_payments_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `day_ends`
--
ALTER TABLE `day_ends`
  ADD CONSTRAINT `day_ends_bank_account_id_foreign` FOREIGN KEY (`bank_account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `day_ends_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `day_ends_cash_account_id_foreign` FOREIGN KEY (`cash_account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `day_ends_closed_by_foreign` FOREIGN KEY (`closed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `dist_dispatch_items`
--
ALTER TABLE `dist_dispatch_items`
  ADD CONSTRAINT `dist_dispatch_items_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`),
  ADD CONSTRAINT `dist_dispatch_items_dist_order_id_foreign` FOREIGN KEY (`dist_order_id`) REFERENCES `dist_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `dist_dispatch_items_dist_order_item_id_foreign` FOREIGN KEY (`dist_order_item_id`) REFERENCES `dist_order_items` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `dist_dispatch_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `dist_orders`
--
ALTER TABLE `dist_orders`
  ADD CONSTRAINT `dist_orders_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `dist_orders_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `dist_orders_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`),
  ADD CONSTRAINT `dist_orders_route_id_foreign` FOREIGN KEY (`route_id`) REFERENCES `dist_routes` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `dist_orders_vehicle_id_foreign` FOREIGN KEY (`vehicle_id`) REFERENCES `dist_vehicles` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `dist_order_items`
--
ALTER TABLE `dist_order_items`
  ADD CONSTRAINT `dist_order_items_dist_order_id_foreign` FOREIGN KEY (`dist_order_id`) REFERENCES `dist_orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `dist_order_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`);

--
-- Constraints for table `employees`
--
ALTER TABLE `employees`
  ADD CONSTRAINT `employees_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `employees_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `expenses`
--
ALTER TABLE `expenses`
  ADD CONSTRAINT `expenses_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `expenses_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `expenses_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`),
  ADD CONSTRAINT `expenses_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `held_sales`
--
ALTER TABLE `held_sales`
  ADD CONSTRAINT `held_sales_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `held_sales_terminal_id_foreign` FOREIGN KEY (`terminal_id`) REFERENCES `pos_terminals` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `held_sales_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `model_has_permissions`
--
ALTER TABLE `model_has_permissions`
  ADD CONSTRAINT `model_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `model_has_roles`
--
ALTER TABLE `model_has_roles`
  ADD CONSTRAINT `model_has_roles_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payroll_lines`
--
ALTER TABLE `payroll_lines`
  ADD CONSTRAINT `payroll_lines_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`),
  ADD CONSTRAINT `payroll_lines_payroll_run_id_foreign` FOREIGN KEY (`payroll_run_id`) REFERENCES `payroll_runs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payroll_runs`
--
ALTER TABLE `payroll_runs`
  ADD CONSTRAINT `payroll_runs_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `payroll_runs_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `payroll_runs_pay_account_id_foreign` FOREIGN KEY (`pay_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `payroll_runs_remit_account_id_foreign` FOREIGN KEY (`remit_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `pos_drafts`
--
ALTER TABLE `pos_drafts`
  ADD CONSTRAINT `pos_drafts_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `pos_drafts_terminal_id_foreign` FOREIGN KEY (`terminal_id`) REFERENCES `pos_terminals` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `pos_drafts_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `pos_terminals`
--
ALTER TABLE `pos_terminals`
  ADD CONSTRAINT `pos_terminals_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD CONSTRAINT `prescriptions_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `prescriptions_sale_id_foreign` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `prescriptions_uploaded_by_foreign` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `prescriptions_verified_by_foreign` FOREIGN KEY (`verified_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `products_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `product_batches`
--
ALTER TABLE `product_batches`
  ADD CONSTRAINT `product_batches_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `product_batches_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `purchases`
--
ALTER TABLE `purchases`
  ADD CONSTRAINT `purchases_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `purchases_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `purchases_supplier_id_foreign` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `purchase_items`
--
ALTER TABLE `purchase_items`
  ADD CONSTRAINT `purchase_items_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `purchase_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `purchase_items_purchase_id_foreign` FOREIGN KEY (`purchase_id`) REFERENCES `purchases` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `role_has_permissions`
--
ALTER TABLE `role_has_permissions`
  ADD CONSTRAINT `role_has_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_has_permissions_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sales`
--
ALTER TABLE `sales`
  ADD CONSTRAINT `sales_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `sales_customer_id_foreign` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `sales_terminal_id_foreign` FOREIGN KEY (`terminal_id`) REFERENCES `pos_terminals` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `sales_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `sales_voided_by_foreign` FOREIGN KEY (`voided_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `sale_items`
--
ALTER TABLE `sale_items`
  ADD CONSTRAINT `sale_items_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`),
  ADD CONSTRAINT `sale_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `sale_items_sale_id_foreign` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sale_returns`
--
ALTER TABLE `sale_returns`
  ADD CONSTRAINT `sale_returns_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `sale_returns_sale_id_foreign` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`),
  ADD CONSTRAINT `sale_returns_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `sale_return_items`
--
ALTER TABLE `sale_return_items`
  ADD CONSTRAINT `sale_return_items_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`),
  ADD CONSTRAINT `sale_return_items_sale_item_id_foreign` FOREIGN KEY (`sale_item_id`) REFERENCES `sale_items` (`id`),
  ADD CONSTRAINT `sale_return_items_sale_return_id_foreign` FOREIGN KEY (`sale_return_id`) REFERENCES `sale_returns` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `staff_advances`
--
ALTER TABLE `staff_advances`
  ADD CONSTRAINT `staff_advances_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `staff_advances_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `staff_advances_employee_id_foreign` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`),
  ADD CONSTRAINT `staff_advances_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `stock_adjustments`
--
ALTER TABLE `stock_adjustments`
  ADD CONSTRAINT `stock_adjustments_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`),
  ADD CONSTRAINT `stock_adjustments_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `stock_adjustment_items`
--
ALTER TABLE `stock_adjustment_items`
  ADD CONSTRAINT `stock_adjustment_items_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`),
  ADD CONSTRAINT `stock_adjustment_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `stock_adjustment_items_stock_adjustment_id_foreign` FOREIGN KEY (`stock_adjustment_id`) REFERENCES `stock_adjustments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `stock_movements`
--
ALTER TABLE `stock_movements`
  ADD CONSTRAINT `stock_movements_batch_id_foreign` FOREIGN KEY (`batch_id`) REFERENCES `product_batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stock_movements_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stock_movements_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stock_movements_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `stock_requests`
--
ALTER TABLE `stock_requests`
  ADD CONSTRAINT `stock_requests_from_branch_id_foreign` FOREIGN KEY (`from_branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stock_requests_requested_by_foreign` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `stock_requests_resolved_by_foreign` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `stock_requests_to_branch_id_foreign` FOREIGN KEY (`to_branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stock_requests_transfer_note_id_foreign` FOREIGN KEY (`transfer_note_id`) REFERENCES `transfer_notes` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `stock_request_items`
--
ALTER TABLE `stock_request_items`
  ADD CONSTRAINT `stock_request_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`),
  ADD CONSTRAINT `stock_request_items_stock_request_id_foreign` FOREIGN KEY (`stock_request_id`) REFERENCES `stock_requests` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `supplier_payments`
--
ALTER TABLE `supplier_payments`
  ADD CONSTRAINT `supplier_payments_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `supplier_payments_branch_id_foreign` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `supplier_payments_supplier_id_foreign` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`),
  ADD CONSTRAINT `supplier_payments_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `supplier_payment_items`
--
ALTER TABLE `supplier_payment_items`
  ADD CONSTRAINT `supplier_payment_items_purchase_id_foreign` FOREIGN KEY (`purchase_id`) REFERENCES `purchases` (`id`),
  ADD CONSTRAINT `supplier_payment_items_supplier_payment_id_foreign` FOREIGN KEY (`supplier_payment_id`) REFERENCES `supplier_payments` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `support_jobs`
--
ALTER TABLE `support_jobs`
  ADD CONSTRAINT `support_jobs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD CONSTRAINT `support_tickets_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `support_tickets_location_id_foreign` FOREIGN KEY (`location_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `transfer_notes`
--
ALTER TABLE `transfer_notes`
  ADD CONSTRAINT `transfer_notes_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transfer_notes_from_branch_id_foreign` FOREIGN KEY (`from_branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transfer_notes_resolved_by_foreign` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transfer_notes_to_branch_id_foreign` FOREIGN KEY (`to_branch_id`) REFERENCES `branches` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `transfer_note_items`
--
ALTER TABLE `transfer_note_items`
  ADD CONSTRAINT `transfer_note_items_product_id_foreign` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transfer_note_items_source_batch_id_foreign` FOREIGN KEY (`source_batch_id`) REFERENCES `product_batches` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `transfer_note_items_transfer_note_id_foreign` FOREIGN KEY (`transfer_note_id`) REFERENCES `transfer_notes` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_default_branch_id_foreign` FOREIGN KEY (`default_branch_id`) REFERENCES `branches` (`id`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
