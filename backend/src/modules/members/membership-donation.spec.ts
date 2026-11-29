import { Prisma } from '@prisma/client';
import { MembersService } from './members.service';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../../database/audit.service';
import { memberPhoneVariants } from '../../common/member-contact';

describe('membership donation amount lookup', () => {
  const query = jest.fn();
  const prisma = { $queryRaw: query } as unknown as PrismaService;
  let service: MembersService;
  beforeEach(() => { jest.clearAllMocks(); service = new MembersService(prisma, {} as AuditService); });

  it.each(['01712345678', '+880 1712345678', '8801712345678', '০০৮৮০১৭১২৩৪৫৬৭৮'])(
    'normalizes registered Bangladeshi phone input %s', (phone) => {
      expect(memberPhoneVariants(phone)).toEqual(['01712345678', '8801712345678', '008801712345678']);
    },
  );

  it.each(['not a phone', '123', '01712345678<script>'])('rejects invalid contact input %s', async (contact) => {
    await expect(service.quoteMembershipDonation({ phoneOrEmail: contact })).rejects.toThrow('registered member email or phone');
    expect(query).not.toHaveBeenCalled();
  });

  it('returns the requested member summary and fee without internal identifiers or unrelated private fields', async () => {
    query.mockResolvedValueOnce([{ id: 'private-id', memberId: 'VBT-A1B2C3', fee: new Prisma.Decimal('500.50'),
      fullName: 'Member fixture', email: 'member@example.invalid', mobile: '01712345678',
      category: 'GENERAL', categoryLabelEn: 'General Member', categoryLabelBn: 'সাধারণ সদস্য',
      nidNo: 'private-nid', adminNote: 'private-note' }]);
    expect(await service.quoteMembershipDonation({ phoneOrEmail: 'member@example.invalid' })).toEqual({
      amount: '500.50', currency: 'BDT', member: { name: 'Member fixture', email: 'member@example.invalid',
        phone: '01712345678', membershipType: 'General Member', membershipTypeBn: 'সাধারণ সদস্য' },
    });
  });

  it('blocks nonmembers and memberships with no payable amount', async () => {
    query.mockResolvedValueOnce([]);
    await expect(service.quoteMembershipDonation({ phoneOrEmail: 'guest@example.invalid' })).rejects.toThrow('No payable approved membership');
  });

  it('requires a member ID instead of guessing between matching memberships', async () => {
    query.mockResolvedValueOnce([{ id: 'one' }, { id: 'two' }]);
    await expect(service.quoteMembershipDonation({ phoneOrEmail: 'shared@example.invalid' })).rejects.toThrow('More than one membership');
  });

  it('rejects a changed or manipulated amount before recording payment', async () => {
    query.mockResolvedValueOnce([{ memberId: 'VBT-A1B2C3', fee: new Prisma.Decimal(500) }]);
    const submit = jest.spyOn(service, 'submitMemberPayment');
    await expect(service.submitMembershipDonation({ phoneOrEmail: 'member@example.invalid', expectedAmount: '1', trxId: 'TEST' }))
      .rejects.toThrow('amount has changed');
    expect(submit).not.toHaveBeenCalled();
  });

  it('uses the membership payment ledger and keeps the public response minimal', async () => {
    query.mockResolvedValueOnce([{ id: 'private-id', memberId: 'VBT-A1B2C3', fee: new Prisma.Decimal(500) }]);
    const submit = jest.spyOn(service, 'submitMemberPayment').mockResolvedValueOnce({
      success: true, memberId: 'VBT-A1B2C3', paymentId: 'payment-1', type: 'INITIAL',
      verificationStatus: 'PENDING_VERIFICATION', message: 'Proof submitted',
    });
    const result = await service.submitMembershipDonation({ phoneOrEmail: 'member@example.invalid', expectedAmount: '500', trxId: 'PROOF-1' });
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ ref: 'VBT-A1B2C3', trxId: 'PROOF-1' }), true, new Prisma.Decimal(500));
    expect(result).not.toHaveProperty('memberId');
    expect(result).toMatchObject({ paymentId: 'payment-1', verificationStatus: 'PENDING_VERIFICATION' });
  });
});
