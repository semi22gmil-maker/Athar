import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import type { AuthenticatedUser } from "../common/auth.types";
import { CurrentUser } from "../common/current-user.decorator";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles } from "../common/roles.decorator";
import { RolesGuard } from "../common/roles.guard";
import {
  MessageInputDto,
  PhotoInputDto,
  ReportInputDto,
  ReportListQueryDto,
  ReportUpdateDto,
  SightingInputDto,
  StatusChangeDto,
  UrgencyDto,
} from "./reports.dto";
import { ReportsService } from "./reports.service";

@Controller("public/reports")
export class PublicReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  list(@Query() query: ReportListQueryDto) {
    return this.reports.publicList(query);
  }

  @Get(":id")
  get(@Param("id", ParseUUIDPipe) id: string) {
    return this.reports.publicGet(id);
  }
}

@Controller("reports")
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get("my")
  @Roles(Role.REPORTER)
  my(
    @CurrentUser() user: AuthenticatedUser,
    @Query("page", new ParseIntPipe({ optional: true })) page = 1,
    @Query("pageSize", new ParseIntPipe({ optional: true })) pageSize = 20,
  ) {
    return this.reports.myList(user.id, page, pageSize);
  }

  @Get()
  @Roles(Role.AUTHORITY, Role.ADMIN)
  list(@Query() query: ReportListQueryDto, @CurrentUser() user: AuthenticatedUser) {
    return this.reports.list(query, user.role);
  }

  @Post()
  @Roles(Role.REPORTER, Role.AUTHORITY)
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: ReportInputDto) {
    return this.reports.create(user, body);
  }

  @Get(":id")
  @Roles(Role.REPORTER, Role.AUTHORITY, Role.ADMIN)
  get(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reports.getForUser(id, user);
  }

  @Patch(":id")
  @Roles(Role.REPORTER)
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ReportUpdateDto,
  ) {
    return this.reports.update(id, user, body);
  }

  @Delete(":id")
  @Roles(Role.REPORTER)
  archive(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reports.archive(id, user);
  }

  @Post(":id/status")
  @Roles(Role.AUTHORITY)
  changeStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: StatusChangeDto,
  ) {
    return this.reports.changeStatus(id, user, body);
  }

  @Patch(":id/urgent")
  @Roles(Role.AUTHORITY)
  urgent(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UrgencyDto,
  ) {
    return this.reports.setUrgent(id, user, body);
  }

  @Get(":id/sightings")
  @Roles(Role.REPORTER, Role.AUTHORITY, Role.ADMIN)
  sightings(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reports.sightings(id, user);
  }

  @Post(":id/sightings")
  @Roles(Role.AUTHORITY)
  addSighting(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: SightingInputDto,
  ) {
    return this.reports.addSighting(id, user, body);
  }

  @Post(":id/photos")
  @Roles(Role.REPORTER)
  photo(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: PhotoInputDto,
  ) {
    return this.reports.addPhoto(id, user, body);
  }

  @Get(":id/messages")
  @Roles(Role.REPORTER, Role.AUTHORITY)
  messages(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reports.messages(id, user);
  }

  @Post(":id/messages")
  @Roles(Role.REPORTER, Role.AUTHORITY)
  message(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: MessageInputDto,
  ) {
    return this.reports.sendMessage(id, user, body);
  }
}
