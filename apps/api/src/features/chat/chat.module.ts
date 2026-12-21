import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PushModule } from '../../core/push/push.module';
import { FeatureFlagsModule } from '../feature-flags/feature-flags.module';
import { StoriesModule } from '../stories/stories.module';
import { ChatArchiveService } from './services/chat-archive.service';
import { ChatPushService } from './services/chat-push.service';
import { ChatAttachmentsService } from './services/chat-attachments.service';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { ChatConversationsService } from './services/chat-conversations.service';
import { ChatMessagesService } from './services/chat-messages.service';
import { ChatParticipantDisplayService } from './services/chat-participant-display.service';
import { ChatProposalsService } from './services/chat-proposals.service';
import { ChatReceiptsService } from './services/chat-receipts.service';
import { jwtSecret } from 'src/core/utils/jwt-secret';

@Module({
  imports: [
    JwtModule.register({
      secret: jwtSecret(),
    }),
    PushModule,
    StoriesModule,
    FeatureFlagsModule,
  ],
  controllers: [ChatController],
  providers: [
    ChatParticipantDisplayService,
    ChatArchiveService,
    ChatPushService,
    ChatAttachmentsService,
    ChatProposalsService,
    ChatReceiptsService,
    ChatConversationsService,
    ChatMessagesService,
    ChatService,
    ChatGateway,
  ],
  // Business Stories C2 sends a chat message for a person; B6 declines the
  // viewings waiting on a closed listing
  exports: [ChatService, ChatGateway, ChatProposalsService],
})
export class ChatModule {}
