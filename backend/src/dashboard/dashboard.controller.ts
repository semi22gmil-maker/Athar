import { Controller, Get, UseGuards } from "@nestjs/common";
import { Role } from "@prisma/client";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles } from "../common/roles.decorator";
import { RolesGuard } from "../common/roles.guard";
import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("authority")
  @Roles(Role.AUTHORITY)
  authority() {
    return this.dashboard.authority();
  }

  @Get("admin")
  @Roles(Role.ADMIN)
  admin() {
    return this.dashboard.admin();
  }
}
