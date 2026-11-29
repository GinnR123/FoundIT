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
  const recovery_rate_percent = total_reports > 0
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

  // 3. Top locations query
  const [locRows] = await db.query(`
    SELECT
      l.location_name,
      SUM(f.report_count) AS report_count
    FROM dw_fact_item_reports f
    JOIN dw_dim_location l ON f.location_key = l.location_key
    GROUP BY l.location_name
    ORDER BY report_count DESC
    LIMIT 5
  `);

  const top_locations = locRows.map(r => ({
    location_name: r.location_name,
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
  const by_day_of_week = dowRows
    .map(r => ({
      day_of_week: r.day_of_week,
      report_count: Number(r.report_count || 0)
    }))
    .sort((a, b) => dayOrder.indexOf(a.day_of_week) - dayOrder.indexOf(b.day_of_week));

  return {
    totals: {
      total_reports,
      open_count,
      resolved_count,
      recovery_rate_percent
    },
    by_category,
    top_locations,
    by_day_of_week
  };
};

module.exports = { getInsights };
