import { JwtService } from '@nestjs/jwt';
import { AdminService } from './admin.service';
import { MembersService } from '../members/members.service';
import { PrismaService } from '../../database/prisma.service';
import { ConfigService } from '../../config/config.service';
import { AuditService } from '../../database/audit.service';

describe('admin-confirmed donation attribution', () => {
  const actor = { sub: 'admin-1', email: 'reviewer@example.invalid', role: 'ADMIN' };
  let donation: any;
  const updateFund = jest.fn();
  const findMember = jest.fn();
  const updateDonation = jest.fn(async ({ data }) => { donation = { ...donation, ...data }; return donation; });
  const findMany = jest.fn().mockResolvedValue([]);
  const tx = {
    donation: { findUnique: jest.fn(async () => donation), update: updateDonation },
    member: { findFirst: findMember, findMany },
    fund: { findUnique: jest.fn().mockResolvedValue({ id: 'fund-1' }), update: updateFund },
  };
  const prisma = { ...tx, $transaction: async (fn: (client: typeof tx) => unknown) => fn(tx) } as unknown as PrismaService;
  const audit = { log: jest.fn() };
  const service = new AdminService(prisma, {} as JwtService, {} as ConfigService, audit as unknown as AuditService);

  beforeEach(() => {
    jest.clearAllMocks();
    donation = { id: 'donation-1', amount: 250, fundId: 'fund-1', status: 'PENDING',
      verificationStatus: 'PENDING_VERIFICATION', requestedMemberId: 'VBT-A1B2C3', memberDbId: null };
    findMember.mockResolvedValue({ id: 'member-1' });
  });

  it('does not link a public claim just because payment was authorized', async () => {
    await service.verifyPayment('donation', donation.id, { action: 'AUTHORIZE' }, actor);
    expect(donation.memberDbId).toBeNull();
    expect(findMember).not.toHaveBeenCalled();
  });

  it('links an explicitly confirmed approved member and records the reviewer', async () => {
    await service.verifyPayment('donation', donation.id, { action: 'AUTHORIZE', confirmedMemberId: 'vbt-a1b2c3' }, actor);
    expect(findMember).toHaveBeenCalledWith({ where: {
      memberId: { equals: 'VBT-A1B2C3', mode: 'insensitive' }, status: 'APPROVED',
    }, select: { id: true } });
    expect(donation).toMatchObject({ memberDbId: 'member-1', status: 'CONFIRMED',
      verificationStatus: 'AUTHORIZED', verifiedByEmail: actor.email, confirmedById: actor.sub });
    expect(audit.log).toHaveBeenCalledWith(actor, expect.objectContaining({ details: expect.objectContaining({ memberDbId: 'member-1' }) }));
  });

  it('rejects unknown, pending, or rejected memberships without changing payment totals', async () => {
    findMember.mockResolvedValueOnce(null);
    await expect(service.verifyPayment('donation', donation.id, {
      action: 'AUTHORIZE', confirmedMemberId: 'VBT-UNKNOWN',
    }, actor)).rejects.toThrow('Approved membership not found');
    expect(updateDonation).not.toHaveBeenCalled();
    expect(updateFund).not.toHaveBeenCalled();
  });

  it('requires an authenticated administrator for explicit member linking', async () => {
    await expect(service.setDonationStatus(donation.id, {
      status: 'CONFIRMED', confirmedMemberId: 'VBT-A1B2C3',
    })).rejects.toThrow('Admin verification required');
    expect(updateDonation).not.toHaveBeenCalled();
  });

  it('does not double-count fund totals when an authorized donation is subsequently linked', async () => {
    await service.verifyPayment('donation', donation.id, { action: 'AUTHORIZE' }, actor);
    await service.verifyPayment('donation', donation.id, { action: 'AUTHORIZE', confirmedMemberId: 'VBT-A1B2C3' }, actor);
    expect(updateFund).toHaveBeenCalledTimes(1);
    expect(donation.memberDbId).toBe('member-1');
  });

  it('clears the member link when authorization is reversed', async () => {
    donation = { ...donation, memberDbId: 'member-1', status: 'CONFIRMED' };
    await service.verifyPayment('donation', donation.id, { action: 'REJECT' }, actor);
    expect(donation).toMatchObject({ memberDbId: null, verificationStatus: 'REJECTED' });
    expect(updateFund).toHaveBeenCalledWith({ where: { id: 'fund-1' }, data: { raised: { decrement: 250 } } });
  });

  it('allows the reviewer to clear an incorrect link without changing the donation amount', async () => {
    donation = { ...donation, memberDbId: 'member-1', status: 'CONFIRMED' };
    await service.verifyPayment('donation', donation.id, { action: 'AUTHORIZE', confirmedMemberId: '' }, actor);
    expect(donation.memberDbId).toBeNull();
    expect(updateFund).not.toHaveBeenCalled();
  });

  it('returns donation history only through memberships owned by the current user', async () => {
    const members = new MembersService(prisma, audit as unknown as AuditService);
    await members.getMyMemberships('signed-in-owner');
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'signed-in-owner' },
      select: expect.objectContaining({ donations: expect.objectContaining({
        where: { status: 'CONFIRMED', verificationStatus: 'AUTHORIZED' },
      }) }) }));
  });

  it('does not reveal personal details, payment references, or internal notes through public status tracking', async () => {
    const members = new MembersService(prisma, audit as unknown as AuditService);
    await members.getStatusByRef('VBT-A1B2C3');
    expect(findMember).toHaveBeenCalledWith(expect.objectContaining({ select: {
      memberId: true, category: true, categoryLabelEn: true, categoryLabelBn: true,
      status: true, createdAt: true,
    } }));
  });
});
