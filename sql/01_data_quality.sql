-- SQLite; every record is simulated. Each SELECT is a separate quality check.
SELECT 'duplicate_work_order_ids' AS check_name, COUNT(*) AS exceptions FROM (SELECT work_order_id FROM work_orders GROUP BY work_order_id HAVING COUNT(*)>1);
SELECT 'work_orders_missing_asset' AS check_name, COUNT(*) AS exceptions FROM work_orders w LEFT JOIN assets a USING(asset_id) WHERE a.asset_id IS NULL;
SELECT 'invalid_work_order_dates' AS check_name, COUNT(*) AS exceptions FROM work_orders WHERE actual_finish_date<>'' AND actual_finish_date<reported_date;
SELECT 'pm_missing_asset' AS check_name, COUNT(*) AS exceptions FROM pm_schedule p LEFT JOIN assets a USING(asset_id) WHERE a.asset_id IS NULL;
SELECT 'downtime_missing_work_order' AS check_name, COUNT(*) AS exceptions FROM downtime_events d LEFT JOIN work_orders w USING(work_order_id) WHERE w.work_order_id IS NULL;
SELECT 'duplicate_migration_source_ids' AS check_name, COUNT(*) AS exceptions FROM (SELECT work_order_id FROM migration_source_work_orders GROUP BY work_order_id HAVING COUNT(*)>1);
SELECT 'duplicate_migration_target_ids' AS check_name, COUNT(*) AS exceptions FROM (SELECT work_order_id FROM migration_target_work_orders GROUP BY work_order_id HAVING COUNT(*)>1);

