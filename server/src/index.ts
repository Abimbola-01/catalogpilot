import "dotenv/config";
import { createApp } from "./app";
import { loadConfig } from "./config";
import { createProvider, loadAiConfig } from "./content/aiConfig";

const config = loadConfig();
const ai = loadAiConfig(); // throws a readable error if the AI settings are wrong; never prints the key
const provider = createProvider(ai);
const app = createApp({
  provider,
  maxRowsPerRequest: ai.AI_MAX_ROWS_PER_REQUEST,
  dailyRowLimit: ai.AI_DAILY_ROW_LIMIT,
});

app.listen(config.PORT, () => {
  console.log(`CatalogPilot API listening on http://localhost:${config.PORT}`);
  console.log(`Content writer: ${provider.info.label}`);
});
