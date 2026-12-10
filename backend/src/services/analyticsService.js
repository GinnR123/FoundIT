const db = require('../config/db');

const getInsights = async () => {
  // 1. Totals query
  const [totalsRows] = await db.query(`
    SELECT
      COUNT(*) AS total_reports,
      SUM(CASE WHEN is_resolved = 0 THEN 1 ELSE 0 END) AS open_count,
      SUM(CASE WHEN is_resolved = 1 THEN 1 ELSE 0 END) AS resolved_count
    FROM dw_fact_item_reports
  `);

  const total_reports = Number(totalsRows[0].total_reports || 0);
  const open_count = Number(totalsRows[0].open_count || 0);
  const resolved_count = Number(totalsRows[0].resolved_count || 0);
  const resolved_rate_percent = total_reports > 0
    ? Number(((resolved_count / total_reports) * 100).toFixed(2))
    : 0;

  // 2. By category query
  const [catRows] = await db.query(`
    SELECT
      c.category_name,
      SUM(CASE WHEN f.item_type = 'LOST' THEN 1 ELSE 0 END) AS lost_count,
      SUM(CASE WHEN f.item_type = 'FOUND' THEN 1 ELSE 0 END) AS found_count
    FROM dw_fact_item_reports f
    JOIN dw_dim_category c ON f.category_key = c.category_key
    GROUP BY c.category_name
    ORDER BY c.category_name
  `);

  const by_category = catRows.map(r => ({
    category_name: r.category_name,
    lost_count: Number(r.lost_count || 0),
    found_count: Number(r.found_count || 0)
  }));

  // 3. Generalized areas. Suppress groups with fewer than three reports.
  const [locRows] = await db.query(`
    SELECT
      CASE WHEN area_count < 3 THEN 'HIDDEN' ELSE area_type END AS area_type,
      SUM(area_count) AS report_count
    FROM (
      SELECT
        COALESCE(l.zone_group, 'OTHER') AS area_type,
        SUM(f.report_count) AS area_count
      FROM dw_fact_item_reports f
      JOIN dw_dim_location l ON f.location_key = l.location_key
      GROUP BY l.zone_group
    ) grouped_areas
    GROUP BY CASE WHEN area_count < 3 THEN 'HIDDEN' ELSE area_type END
    ORDER BY report_count DESC
  `);

  const area_types = locRows.map(r => ({
    area_type: r.area_type,
    report_count: Number(r.report_count || 0)
  }));

  // 4. By day of week query
  const [dowRows] = await db.query(`
    SELECT
      d.day_of_week,
      SUM(f.report_count) AS report_count
    FROM dw_fact_item_reports f
    JOIN dw_dim_date d ON f.date_key = d.date_key
    GROUP BY d.day_of_week
  `);

  const dayOrder = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const countsByDay = new Map(dowRows.map(r => [r.day_of_week, Number(r.report_count || 0)]));
  const by_day_of_week = dayOrder.map(day_of_week => ({
    day_of_week,
    report_count: countsByDay.get(day_of_week) || 0
  }));

  // 5. By month query
  const [monthRows] = await db.query(`
    SELECT
      d.month_name,
      SUM(f.report_count) AS report_count
    FROM dw_fact_item_reports f
    JOIN dw_dim_date d ON f.date_key = d.date_key
    GROUP BY d.month_name
  `);

  const monthsOfYear = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const by_month = monthRows
    .map(r => ({
      month_name: r.month_name,
      report_count: Number(r.report_count || 0)
    }))
    .sort((a, b) => monthsOfYear.indexOf(a.month_name) - monthsOfYear.indexOf(b.month_name));

  // 6. By year query
  const [yearRows] = await db.query(`
    SELECT
      YEAR(d.full_date) AS year,
      SUM(f.report_count) AS report_count
    FROM dw_fact_item_reports f
    JOIN dw_dim_date d ON f.date_key = d.date_key
    GROUP BY YEAR(d.full_date)
    ORDER BY year ASC
  `);

  const by_year = yearRows.map(r => ({
    year: Number(r.year),
    report_count: Number(r.report_count || 0)
  }));

  // 7. Last refreshed timestamp query
  const [runRows] = await db.query('SELECT ran_at FROM dw_etl_runs ORDER BY run_id DESC LIMIT 1');
  const last_refreshed_at = runRows.length > 0 ? runRows[0].ran_at : null;

  return {
    totals: {
      total_reports,
      open_count,
      resolved_count,
      resolved_rate_percent
    },
    by_category,
    area_types,
    by_day_of_week,
    by_month,
    by_year,
    last_refreshed_at
  };
};

module.exports = { getInsights };
