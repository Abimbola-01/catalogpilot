import "dotenv/config";
import { createApp } from "./app";
import { loadConfig } from "./config";

const config = loadConfig();
const app = createApp();

app.listen(config.PORT, () => {
  console.log(`CatalogPilot API listening on http://localhost:${config.PORT}`);
});
