import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';
import { PrismaService } from '../../core/prisma/prisma.service';
import { PresenceService } from '../../core/trust-signals/presence.service';
import { ActivityService } from '../analytics/activity/activity.service';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { ChatArchiveService } from './services/chat-archive.service';
import { ChatPushService } from './services/chat-push.service';
import { ChatReceiptsService } from './services/chat-receipts.service';

// Opening the app connects the chat socket: that counts as activity too
describe('ChatGateway connect and daily activity', () => {
  const build = (payload: Record<string, unknown>) => {
    const record = jest.fn();
    const gateway = new ChatGateway(
      { verify: () => payload } as unknown as JwtService,
      {} as ChatService,
      {
        conversationParticipant: { findMany: jest.fn().mockResolvedValue([]) },
      } as unknown as PrismaService,
      new PresenceService({
        identity: { update: jest.fn().mockResolvedValue({}) },
      } as unknown as PrismaService),
      {} as ChatPushService,
      {} as ChatReceiptsService,
      {} as ChatArchiveService,
      { record } as unknown as ActivityService,
    );
    // Delivery of waiting messages is not under test
    (
      gateway as unknown as { deliverWaiting: () => Promise<void> }
    ).deliverWaiting = () => Promise.resolve();
    return { gateway, record };
  };
  const socket = () =>
    ({
      id: 's-1',
      handshake: { auth: { token: 't' }, headers: {} },
      join: jest.fn(),
      disconnect: jest.fn(),
    }) as unknown as Socket;

  beforeEach(() =>
    jest.spyOn(console, 'log').mockImplementation(() => undefined),
  );
  afterEach(() => jest.restoreAllMocks());

  it('records the persona on connect', async () => {
    const { gateway, record } = build({
      sub: 'u-1',
      ident: 'i-1',
      type: 'OFFICE',
    });
    await gateway.handleConnection(socket());
    expect(record).toHaveBeenCalledWith({
      userId: 'u-1',
      identityId: 'i-1',
      identityType: 'OFFICE',
    });
  });

  it('does not record a special-purpose token', async () => {
    const { gateway, record } = build({
      sub: 'u-1',
      ident: 'i-1',
      type: 'OFFICE',
      kind: 'reactivation',
    });
    await gateway.handleConnection(socket());
    expect(record).not.toHaveBeenCalled();
  });
});
