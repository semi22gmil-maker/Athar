import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import type { AuthenticatedUser } from "../common/auth.types";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { RolesGuard } from "../common/roles.guard";
import { Roles } from "../common/roles.decorator";
import { Role } from "@prisma/client";
import {
  CreateUserDto,
  UpdateUserDto,
  UserListQueryDto,
  UserStatusDto,
} from "./users.dto";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(
    @Query() query: UserListQueryDto,
    @Query("page", new ParseIntPipe({ optional: true })) page = 1,
    @Query("pageSize", new ParseIntPipe({ optional: true })) pageSize = 20,
  ) {
    return this.users.list(query, Math.max(1, page), Math.min(100, Math.max(1, pageSize)));
  }

  @Post()
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() body: CreateUserDto,
  ) {
    return this.users.create(actor.id, body);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.users.get(id);
  }

  @Patch(":id")
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UpdateUserDto,
  ) {
    return this.users.update(actor.id, id, body);
  }

  @Patch(":id/status")
  setStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: UserStatusDto,
  ) {
    return this.users.setStatus(actor.id, id, body);
  }

  @Post(":id/archive")
  archive(
    @CurrentUser() actor: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.users.archive(actor.id, id);
  }
}
