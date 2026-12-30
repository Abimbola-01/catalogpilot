import { createApp } from "./app.js";
import { config } from "./config.js";

createApp().listen(config.PORT, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(`API running at http://localhost:${config.PORT}`);
});
