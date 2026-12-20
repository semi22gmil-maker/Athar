import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { verify } from "jsonwebtoken";
import { Role } from "@prisma/client";
import { AuthenticatedUser } from "../common/auth.types";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles } from "../common/roles.decorator";
import { RolesGuard } from "../common/roles.guard";
import { UploadUrlDto } from "./storage.dto";
import { StorageService } from "./storage.service";
import { PrismaService } from "../prisma/prisma.service";
import { pipeline } from "node:stream/promises";

@Controller("storage")
export class StorageController {
  constructor(
    private readonly storage: StorageService,
    private readonly prisma: PrismaService,
  ) {}

  @Post("uploads/request-url")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.REPORTER, Role.AUTHORITY)
  requestUpload(
    @Body() body: UploadUrlDto,
    @CurrentUser() _user: AuthenticatedUser,
  ) {
    return this.storage.requestUploadUrl(body.name, body.size, body.contentType);
  }

  @Get("objects/:id")
  async serveObject(
    @Param("id") id: string,
    @Headers("authorization") authorization: string | undefined,
    @Res() response: Response,
  ) {
    const objectPath = `/objects/${id}`;
    const userId = await this.optionalUserId(authorization);
    const { photo, isPublic } = await this.storage.canReadObject(objectPath, userId);
    await this.storage.assertUploadMatches(objectPath, photo.mimeType, photo.sizeBytes);
    const object = await this.storage.streamObject(objectPath, isPublic);
    response.setHeader("Content-Type", object.contentType);
    response.setHeader("Content-Length", String(object.size));
    response.setHeader("Cache-Control", object.cacheControl);
    await pipeline(object.stream, response);
  }

  private async optionalUserId(authorization?: string) {
    const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return undefined;
    try {
      const secret = process.env.JWT_SECRET ?? process.env.SESSION_SECRET;
      if (!secret || secret.length < 24) return undefined;
      const payload = verify(token, secret) as { sub?: string };
      if (!payload.sub) return undefined;
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, isActive: true, isArchived: true },
      });
      return user?.isActive && !user.isArchived ? user.id : undefined;
    } catch {
      return undefined;
    }
  }
}
