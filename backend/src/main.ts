import "reflect-metadata";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NextFunction, Request, Response } from "express";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/api-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set("trust proxy", 1);
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  const frontendDirectory = resolve(process.cwd(), "../frontend/dist/public");
  const frontendIndex = resolve(frontendDirectory, "index.html");
  if (existsSync(frontendIndex)) {
    app.useStaticAssets(frontendDirectory, { index: false });
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (
        request.method !== "GET" ||
        request.path === "/api" ||
        request.path.startsWith("/api/")
      ) {
        next();
        return;
      }
      if (request.accepts("html")) {
        response.sendFile(frontendIndex);
        return;
      }
      next();
    });
  }
  const port = Number(process.env.PORT ?? 8080);
  await app.listen(port, "0.0.0.0");
}

void bootstrap();
