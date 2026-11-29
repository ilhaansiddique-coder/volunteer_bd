import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DonationDto } from './submissions.dto';
import { SubmissionsService } from './submissions.service';
import { PrismaService } from '../../database/prisma.service';

describe('guest donation member reference privacy', () => {
  const member = { findFirst: jest.fn(), findUnique: jest.fn() };
  const create = jest.fn(async ({ data }) => ({ ...data, id: 'donation-1' }));
  const service = new SubmissionsService({ donation: { create }, member } as unknown as PrismaService);
  beforeEach(() => jest.clearAllMocks());

  it('blocks the unrestricted donation endpoint from bypassing membership payment validation', async () => {
    await expect(service.createDonation({ amount: '1', phoneOrEmail: 'guest@example.invalid', type: 'MEMBERSHIP' }))
      .rejects.toThrow('Use Membership Donation');
    expect(create).not.toHaveBeenCalled();
  });

  it.each(['VBT-A1B2C3', 'VBT-NO-SUCH-MEMBER'])('stores %s only as an unverified claim', async (memberId) => {
    const response = await service.createDonation({ amount: '250', phoneOrEmail: 'guest@example.invalid', memberId });
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({
      requestedMemberId: memberId, status: 'PENDING', verificationStatus: 'PENDING_VERIFICATION',
    }) });
    expect(create.mock.calls[0][0].data).not.toHaveProperty('memberDbId');
    expect(member.findFirst).not.toHaveBeenCalled();
    expect(member.findUnique).not.toHaveBeenCalled();
    expect(Object.keys(response).sort()).toEqual(['id', 'message', 'status', 'success', 'txnId', 'verificationStatus']);
    expect(response).not.toHaveProperty('member');
    expect(response).not.toHaveProperty('memberId');
  });

  it('keeps anonymous donations working without a member ID', async () => {
    await service.createDonation({ amount: '100', phoneOrEmail: 'guest@example.invalid' });
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ requestedMemberId: null }) });
  });

  it.each(['', '   ', undefined])('accepts an omitted or blank reference: %s', async (memberId) => {
    const dto = plainToInstance(DonationDto, { amount: '100', phoneOrEmail: 'guest', memberId });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.memberId).toBeUndefined();
  });

  it('normalizes the reference without fetching a profile', async () => {
    const dto = plainToInstance(DonationDto, { amount: '100', phoneOrEmail: 'guest', memberId: ' vbt-a1b2c3 ' });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.memberId).toBe('VBT-A1B2C3');
  });

  it.each(['a', '../member', 'x'.repeat(65), { id: 'VBT-A1B2C3' }])('rejects malformed references: %s', async (memberId) => {
    const dto = plainToInstance(DonationDto, { amount: '100', phoneOrEmail: 'guest', memberId });
    expect((await validate(dto)).some(e => e.property === 'memberId')).toBe(true);
  });

  it.each(['memberDbId', 'confirmedMemberId', 'verificationStatus'])('rejects forged public linking field %s', async (field) => {
    const dto = plainToInstance(DonationDto, { amount: '100', phoneOrEmail: 'guest', [field]: 'forged' });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.some(e => e.property === field)).toBe(true);
  });
});
