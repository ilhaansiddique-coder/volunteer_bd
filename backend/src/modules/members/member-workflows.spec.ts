import { ForbiddenException } from '@nestjs/common';
import { MembersService } from './members.service';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../../database/audit.service';

describe('member club and category chat workflows', () => {
  const audit = { log: jest.fn() } as unknown as AuditService;

  it('only lets an approved member submit a club application for their own profile', async () => {
    const update = jest.fn();
    const prisma = {
      member: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'member-db-id',
          memberId: 'VBT-A1B2C3',
          fullName: 'Member',
          status: 'PENDING',
          clubApplicationStatus: null,
        }),
        update,
      },
    } as unknown as PrismaService;
    const service = new MembersService(prisma, audit);

    await expect(
      service.submitClubApplication('user-1', 'VBT-A1B2C3', 'Please consider my application'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(update).not.toHaveBeenCalled();
  });

  it('stores trimmed messages only after checking approved category membership', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'message-1' });
    const memberFindFirst = jest.fn().mockResolvedValue({ id: 'member-db-id' });
    const prisma = {
      siteSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      member: { findFirst: memberFindFirst },
      memberChatMessage: { create },
    } as unknown as PrismaService;
    const service = new MembersService(prisma, audit);

    await service.createMemberChatMessage('user-1', 'general', '  Hello members  ');

    expect(memberFindFirst).toHaveBeenCalledWith({
      where: { userId: 'user-1', category: 'general', status: 'APPROVED' },
      select: { id: true },
    });
    expect(create).toHaveBeenCalledWith({
      data: { category: 'general', userId: 'user-1', body: 'Hello members' },
      select: expect.any(Object),
    });
  });

  it('denies access to category rooms without an approved matching membership', async () => {
    const memberFindFirst = jest.fn().mockResolvedValue(null);
    const create = jest.fn();
    const prisma = {
      siteSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      member: { findFirst: memberFindFirst },
      memberChatMessage: { create },
    } as unknown as PrismaService;
    const service = new MembersService(prisma, audit);

    await expect(
      service.createMemberChatMessage('user-1', 'general', 'Do not store this'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(create).not.toHaveBeenCalled();
  });
});
