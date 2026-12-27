import { app } from "./app.js";
import { config } from "./config.js";

app.listen(config.PORT, "127.0.0.1", (error) => {
  if (error) throw error;
  console.log(`API running at http://localhost:${config.PORT}`);
});
