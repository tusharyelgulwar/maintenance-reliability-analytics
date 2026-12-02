-- SQLite row-level reconciliation by stable work_order_id key.
WITH s AS (SELECT * FROM migration_source_work_orders), t AS (SELECT * FROM migration_target_work_orders)
SELECT COALESCE(s.work_order_id,t.work_order_id) AS work_order_id,
 CASE WHEN s.work_order_id IS NULL THEN 'TARGET_ONLY' WHEN t.work_order_id IS NULL THEN 'SOURCE_ONLY'
 ELSE 'FIELD_MISMATCH' END AS reconciliation_status,
 CASE WHEN s.work_order_id IS NOT NULL AND t.work_order_id IS NOT NULL AND COALESCE(s.status,'')<>COALESCE(t.status,'') THEN 1 ELSE 0 END AS status_mismatch,
 CASE WHEN s.work_order_id IS NOT NULL AND t.work_order_id IS NOT NULL AND ABS(CAST(s.actual_cost AS REAL)-CAST(t.actual_cost AS REAL))>0.005 THEN 1 ELSE 0 END AS cost_mismatch,
 CASE WHEN s.work_order_id IS NOT NULL AND t.work_order_id IS NOT NULL AND COALESCE(s.asset_id,'')<>COALESCE(t.asset_id,'') THEN 1 ELSE 0 END AS asset_mismatch,
 s.status AS source_status,t.status AS target_status,s.actual_cost AS source_cost,t.actual_cost AS target_cost
FROM s FULL OUTER JOIN t ON s.work_order_id=t.work_order_id
WHERE s.work_order_id IS NULL OR t.work_order_id IS NULL OR COALESCE(s.status,'')<>COALESCE(t.status,'') OR ABS(CAST(s.actual_cost AS REAL)-CAST(t.actual_cost AS REAL))>0.005 OR COALESCE(s.asset_id,'')<>COALESCE(t.asset_id,'')
ORDER BY reconciliation_status,work_order_id;
WITH s AS (SELECT * FROM migration_source_work_orders), t AS (SELECT * FROM migration_target_work_orders)
SELECT SUM(CASE WHEN COALESCE(s.status,'')<>COALESCE(t.status,'') THEN 1 ELSE 0 END) AS status_mismatches,
 SUM(CASE WHEN ABS(CAST(s.actual_cost AS REAL)-CAST(t.actual_cost AS REAL))>0.005 THEN 1 ELSE 0 END) AS cost_mismatches,
 SUM(CASE WHEN COALESCE(s.asset_id,'')<>COALESCE(t.asset_id,'') THEN 1 ELSE 0 END) AS asset_mismatches
FROM s JOIN t USING(work_order_id);
WITH s AS (SELECT work_order_id FROM migration_source_work_orders), t AS (SELECT work_order_id FROM migration_target_work_orders)
SELECT (SELECT COUNT(*) FROM s) AS source_rows,(SELECT COUNT(*) FROM t) AS target_rows,
 (SELECT COUNT(*) FROM s LEFT JOIN t USING(work_order_id) WHERE t.work_order_id IS NULL) AS source_only,
 (SELECT COUNT(*) FROM t LEFT JOIN s USING(work_order_id) WHERE s.work_order_id IS NULL) AS target_only,
 (SELECT COUNT(*) FROM s JOIN t USING(work_order_id)) AS matched_keys;

