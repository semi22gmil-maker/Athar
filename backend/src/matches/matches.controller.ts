import {
  Body,
  Controller,
  Get,
  Param,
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
import { MatchDecisionDto, MatchListQueryDto } from "./matches.dto";
import { MatchesService } from "./matches.service";

@Controller("matches")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.AUTHORITY)
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Get()
  list(@Query() query: MatchListQueryDto) {
    return this.matches.list(query);
  }

  @Post("recalculate")
  recalculate() {
    return this.matches.recalculate();
  }

  @Patch(":id/decision")
  decide(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: MatchDecisionDto,
  ) {
    return this.matches.decide(id, user, body);
  }
}
