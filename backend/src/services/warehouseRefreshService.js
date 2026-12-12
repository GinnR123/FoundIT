const { runEtl } = require('./etlService');

const REFRESH_DEBOUNCE_MS = 500;
let scheduledRefresh = null;
let activeRefresh = null;
let refreshRequestedAgain = false;

const isWarehouseRefreshRunning = () => Boolean(activeRefresh);

const refreshWarehouse = async () => {
  if (scheduledRefresh) {
    clearTimeout(scheduledRefresh);
    scheduledRefresh = null;
  }

  if (activeRefresh) {
    refreshRequestedAgain = true;
    return activeRefresh;
  }

  activeRefresh = (async () => {
    let summary;
    do {
      refreshRequestedAgain = false;
      summary = await runEtl();
    } while (refreshRequestedAgain);
    return summary;
  })();

  try {
    return await activeRefresh;
  } finally {
    activeRefresh = null;
  }
};

const scheduleWarehouseRefresh = () => {
  if (scheduledRefresh) clearTimeout(scheduledRefresh);
  scheduledRefresh = setTimeout(() => {
    scheduledRefresh = null;
    refreshWarehouse().catch((err) => {
      console.error('[ETL] Automatic warehouse refresh failed:', err);
    });
  }, REFRESH_DEBOUNCE_MS);
};

module.exports = {
  isWarehouseRefreshRunning,
  refreshWarehouse,
  scheduleWarehouseRefresh
};
