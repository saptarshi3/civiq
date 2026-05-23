import http from "node:http";
import express from "express";
import pinoHttpPackage from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { apiLimiter, securityMiddleware } from "./middlewares/security.js";
import { apiRouter } from "./routes/index.js";
import { initRealtime } from "./realtime.js";
import { errorHandler } from "./utils/errors.js";

const app = express();
const pinoHttp = pinoHttpPackage as unknown as (options: { logger: typeof logger }) => express.RequestHandler;

app.set("trust proxy", 1);
app.use(pinoHttp({ logger }));
app.use(securityMiddleware);
app.use("/api", apiLimiter, apiRouter);

app.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true, service: "civiq-api" });
});

app.use(errorHandler);

const server = http.createServer(app);
initRealtime(server);

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "Civiq API listening");
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  server.close();
});
