import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./lib/logger";

createApp().listen(env.PORT, "0.0.0.0", () => {
  logger.info(`API listening on http://localhost:${env.PORT}`);
});
