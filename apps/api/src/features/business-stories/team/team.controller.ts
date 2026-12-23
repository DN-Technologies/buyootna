import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { CreateStoryUploadDto } from '../../stories/dto/create-story-upload.dto';
import { BusinessStoriesGuard } from '../business-stories.guard';
import {
  ChangeRoleDto,
  InviteMemberDto,
  ReviewReasonDto,
  TeamPublishDto,
} from './dto/team.dto';
import { ReviewService } from './review.service';
import { TeamStoriesService } from './team-stories.service';
import { TeamGuard } from './team.guard';
import { TeamService } from './team.service';

/**
 * Business Stories F1 «فريق العمل», the owner's side: on its own company
 * or office persona. 404 while `business-stories` or `bstories-team` is
 * off. See docs/business-stories/f1-security-review.md.
 */
@ApiTags('Business Stories: team')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard, TeamGuard)
@Controller('business-stories/team')
export class TeamController {
  constructor(
    private readonly team: TeamService,
    private readonly teamStories: TeamStoriesService,
    private readonly reviews: ReviewService,
  ) {}

  @Get()
  @ApiOperation({
    summary: "The owner's team: members, roles and the activity log",
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser) {
    return this.team.team(u);
  }

  @Post('invites')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary:
      'Invites a Buyootna account by phone; the same answer whether or not the number has one',
  })
  @ApiCommonErrors()
  invite(@CurrentUser() u: RequestUser, @Body() dto: InviteMemberDto) {
    return this.team.invite(u, dto);
  }

  @Patch('members/:id')
  @ApiOperation({ summary: "Changes a member's role" })
  @ApiCommonErrors()
  changeRole(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeRoleDto,
  ) {
    return this.team.changeRole(u, id, dto);
  }

  @Delete('members/:id')
  @ApiOperation({
    summary: 'Removes a member (or cancels an invite); immediate',
  })
  @ApiCommonErrors()
  remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.team.remove(u, id);
  }

  // ── F2: the owner reviews its editors' drafts ───────────────────────

  @Get('reviews')
  @ApiOperation({ summary: "Editors' drafts waiting for the owner's review" })
  @ApiCommonErrors()
  ownerQueue(@CurrentUser() u: RequestUser) {
    return this.reviews.ownerQueue(u);
  }

  @Post('reviews/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approves a draft: it goes out now as the business',
  })
  @ApiCommonErrors()
  ownerApprove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.reviews.decide(
      this.reviews.ownerReviewer(u),
      id,
      'APPROVE',
      undefined,
    );
  }

  @Post('reviews/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rejects a draft with a reason; its files go' })
  @ApiCommonErrors()
  ownerReject(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewReasonDto,
  ) {
    return this.reviews.decide(
      this.reviews.ownerReviewer(u),
      id,
      'REJECT',
      dto.reason,
    );
  }

  @Post('reviews/:id/changes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sends a draft back to its editor with a reason' })
  @ApiCommonErrors()
  ownerChanges(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewReasonDto,
  ) {
    return this.reviews.decide(
      this.reviews.ownerReviewer(u),
      id,
      'CHANGES',
      dto.reason,
    );
  }

  // ── A member acting for a business: checked on every request ─────────

  @Get(':businessId/stories')
  @ApiOperation({
    summary: "A member's own stories for the business (last day)",
  })
  @ApiCommonErrors()
  mine(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return this.teamStories.mine(u, businessId);
  }

  @Post(':businessId/uploads')
  @ApiOperation({
    summary: 'An upload slot for a story of the business (manager)',
  })
  @ApiCommonErrors()
  upload(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: CreateStoryUploadDto,
  ) {
    return this.teamStories.upload(u, businessId, dto);
  }

  @Post(':businessId/stories/:id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publishes their uploaded story for the business (manager)',
  })
  @ApiCommonErrors()
  publish(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TeamPublishDto,
  ) {
    return this.teamStories.publish(u, businessId, id, dto);
  }

  @Delete(':businessId/stories/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Deletes a story they made for the business (manager)',
  })
  @ApiCommonErrors()
  async removeStory(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.teamStories.remove(u, businessId, id);
  }

  // ── F2: editors send drafts; managers review ────────────────────────

  @Post(':businessId/stories/:id/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'An editor sends their uploaded draft for review' })
  @ApiCommonErrors()
  submit(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TeamPublishDto,
  ) {
    return this.reviews.submit(u, businessId, id, dto);
  }

  @Get(':businessId/reviews')
  @ApiOperation({ summary: "A manager's review queue for the business" })
  @ApiCommonErrors()
  managerQueue(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return this.reviews.managerQueue(u, businessId);
  }

  @Post(':businessId/reviews/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiCommonErrors()
  async managerApprove(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    const reviewer = await this.reviews.managerReviewer(u, businessId);
    return this.reviews.decide(reviewer, id, 'APPROVE', undefined);
  }

  @Post(':businessId/reviews/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiCommonErrors()
  async managerReject(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewReasonDto,
  ) {
    const reviewer = await this.reviews.managerReviewer(u, businessId);
    return this.reviews.decide(reviewer, id, 'REJECT', dto.reason);
  }

  @Post(':businessId/reviews/:id/changes')
  @HttpCode(HttpStatus.OK)
  @ApiCommonErrors()
  async managerChanges(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewReasonDto,
  ) {
    const reviewer = await this.reviews.managerReviewer(u, businessId);
    return this.reviews.decide(reviewer, id, 'CHANGES', dto.reason);
  }
}

/** F1, the member's side: their invites and teams, on any persona. */
@ApiTags('Business Stories: team')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard, TeamGuard)
@Controller('business-stories/memberships')
export class MembershipsController {
  constructor(private readonly team: TeamService) {}

  @Get()
  @ApiOperation({ summary: 'Invites and the teams the account is in' })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser) {
    return this.team.memberships(u);
  }

  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @ApiCommonErrors()
  accept(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.team.accept(u, id);
  }

  @Post(':id/decline')
  @HttpCode(HttpStatus.OK)
  @ApiCommonErrors()
  decline(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.team.decline(u, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Leaves a team' })
  @ApiCommonErrors()
  leave(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.team.leave(u, id);
  }
}
