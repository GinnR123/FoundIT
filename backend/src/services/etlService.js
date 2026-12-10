const db = require('../config/db');

const runEtl = async () => {
  console.log('Starting ETL process...');

  await db.query('DELETE FROM dw_fact_item_reports WHERE source_item_id IN (SELECT id FROM items WHERE deleted_at IS NOT NULL)');
  const [items] = await db.query('SELECT * FROM items WHERE deleted_at IS NULL');
  let extracted = items.length;
  let rejected = 0;
  let loaded = 0;

  for (const item of items) {
    // 1. Data Quality Validation
    if (!item.title || !item.category || !item.location_name || !item.created_at) {
      console.warn(`[ETL] Skipping item ID ${item.id}: missing required fields.`);
      rejected++;
      continue;
    }

    const createdDate = new Date(item.created_at);
    if (isNaN(createdDate.getTime())) {
      console.warn(`[ETL] Skipping item ID ${item.id}: invalid created_at date.`);
      rejected++;
      continue;
    }

    // 2. Standardization
    const categoryName = item.category.trim();
    const locationName = item.location_name.trim();

    // 3. Date Dimension Calculations
    const year = createdDate.getFullYear();
    const month = String(createdDate.getMonth() + 1).padStart(2, '0');
    const day = String(createdDate.getDate()).padStart(2, '0');
    const dateKey = parseInt(`${year}${month}${day}`, 10);
    const fullDate = `${year}-${month}-${day}`;

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const monthsOfYear = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    const dayOfWeek = daysOfWeek[createdDate.getDay()];
    const monthName = monthsOfYear[createdDate.getMonth()];

    // Calculate ISO week number
    const targetDate = new Date(createdDate.valueOf());
    const dayNr = (createdDate.getDay() + 6) % 7;
    targetDate.setDate(targetDate.getDate() - dayNr + 3);
    const firstThursday = targetDate.valueOf();
    targetDate.setMonth(0, 1);
    if (targetDate.getDay() !== 4) {
      targetDate.setMonth(0, 1 + ((4 - targetDate.getDay() + 7) % 7));
    }
    const weekNumber = 1 + Math.round((firstThursday - targetDate.valueOf()) / 604800000);

    // Load dw_dim_date
    await db.query(
      `INSERT INTO dw_dim_date (date_key, full_date, day_of_week, week_number, month_name)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE day_of_week = VALUES(day_of_week), week_number = VALUES(week_number), month_name = VALUES(month_name)`,
      [dateKey, fullDate, dayOfWeek, weekNumber, monthName]
    );

    // Load dw_dim_category
    await db.query(
      `INSERT INTO dw_dim_category (category_name)
       VALUES (?)
       ON DUPLICATE KEY UPDATE category_name = VALUES(category_name)`,
      [categoryName]
    );
    const [catRows] = await db.query('SELECT category_key FROM dw_dim_category WHERE category_name = ?', [categoryName]);
    const categoryKey = catRows[0].category_key;

    // Load dw_dim_location
    const zoneGroup = item.area_type || 'OTHER';
    await db.query(
      `INSERT INTO dw_dim_location (location_name, zone_group)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE location_name = VALUES(location_name), zone_group = VALUES(zone_group)`,
      [locationName, zoneGroup]
    );
    const [locRows] = await db.query('SELECT location_key FROM dw_dim_location WHERE location_name = ?', [locationName]);
    const locationKey = locRows[0].location_key;

    // Calculate hours to resolve if item is resolved & has matched_item_id
    let hoursToResolve = null;
    const isResolved = item.status === 'RESOLVED' ? 1 : 0;
    const hasMatch = item.matched_item_id ? 1 : 0;

    if (isResolved && item.matched_item_id) {
      const [matchedRows] = await db.query('SELECT created_at FROM items WHERE id = ?', [item.matched_item_id]);
      if (matchedRows.length > 0) {
        const matchedDate = new Date(matchedRows[0].created_at);
        const diffMs = Math.abs(matchedDate.getTime() - createdDate.getTime());
        hoursToResolve = (diffMs / (1000 * 60 * 60)).toFixed(2);
      }
    }

    // Load dw_fact_item_reports
    await db.query(
      `INSERT INTO dw_fact_item_reports
       (source_item_id, date_key, category_key, location_key, item_type, report_count, is_resolved, hours_to_resolve, has_match)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         date_key = VALUES(date_key),
         category_key = VALUES(category_key),
         location_key = VALUES(location_key),
         item_type = VALUES(item_type),
         is_resolved = VALUES(is_resolved),
         hours_to_resolve = VALUES(hours_to_resolve),
         has_match = VALUES(has_match)`,
      [item.id, dateKey, categoryKey, locationKey, item.type, isResolved, hoursToResolve, hasMatch]
    );

    loaded++;
  }

  // Record the ETL run
  await db.query(
    'INSERT INTO dw_etl_runs (extracted_count, rejected_count, loaded_count) VALUES (?, ?, ?)',
    [extracted, rejected, loaded]
  );

  const summary = { extracted, rejected, loaded };
  console.log(`[ETL Complete] Extracted: ${extracted}, Rejected: ${rejected}, Loaded: ${loaded}`);
  return summary;
};

// Executable entrypoint for `npm run etl`
if (require.main === module) {
  runEtl()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[ETL Failed]', err);
      process.exit(1);
    });
}

module.exports = { runEtl };
