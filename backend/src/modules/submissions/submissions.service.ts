import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import {
  assertTrxIdNotAlreadyAuthorized,
  isValidPaymentReceipt,
} from '../../common/payment-accounts';
import {
  SubscribeDto,
  ContactDto,
  DonationDto,
  ApplicationDto,
} from './submissions.dto';
import { randomUUID } from 'crypto';

@Injectable()
export class SubmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async createSubscriber(dto: SubscribeDto) {
    try {
      const subscriber = await this.prisma.subscriber.create({
        data: { email: dto.email.toLowerCase() },
      });
      return { success: true, id: subscriber.id };
    } catch (error) {
      if ((error as { code?: string }).code === 'P2002') {
        throw new ConflictException('You are already subscribed');
      }
      throw error;
    }
  }

  createContact(dto: ContactDto) {
    return this.prisma.contactMessage.create({ data: dto }).then(() => ({
      success: true,
    }));
  }

  async createDonation(dto: DonationDto) {
    if (dto.type === 'MEMBERSHIP') {
      throw new BadRequestException('Use Membership Donation to verify your registered contact and payment amount');
    }
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Please provide a valid donation amount');
    }
    if (dto.fundId) {
      const fund = await this.prisma.fund.findUnique({ where: { id: dto.fundId } });
      if (!fund) throw new NotFoundException('Selected fund not found');
    }
    if (dto.activityId) {
      const activity = await this.prisma.activity.findUnique({ where: { id: dto.activityId } });
      if (!activity) throw new NotFoundException('Selected event not found');
    }
    if (dto.receipt && !isValidPaymentReceipt(dto.receipt)) {
      throw new BadRequestException('Payment receipt must be a PNG/JPG/WebP image or PDF under 5MB');
    }
    await assertTrxIdNotAlreadyAuthorized(this.prisma, dto.paymentTrxId);

    let paidAt: Date | null = null;
    if (dto.paidAt) {
      const parsed = new Date(dto.paidAt);
      if (!Number.isNaN(parsed.getTime())) paidAt = parsed;
    }

    const hasProof = Boolean(dto.paymentTrxId?.trim() || dto.receipt);

    const donation = await this.prisma.donation.create({
      data: {
        name: dto.name,
        // This is an unverified claim. Do not look up members or disclose
        // membership existence through this unauthenticated endpoint.
        requestedMemberId: dto.memberId?.trim().toUpperCase() || null,
        phoneOrEmail: dto.phoneOrEmail,
        amount,
        type: dto.type ?? 'REGULAR',
        fundId: dto.fundId ?? null,
        activityId: dto.activityId ?? null,
        feeCovered: Boolean(dto.feeCovered),
        paymentCategory: dto.paymentCategory?.trim() || null,
        paymentChannel: dto.paymentChannel?.trim() || null,
        accountNumberPaidTo: dto.accountNumberPaidTo?.trim() || null,
        senderAccount: dto.senderAccount?.trim() || null,
        paymentTrxId: dto.paymentTrxId?.trim() || null,
        paidAt: paidAt || (hasProof ? new Date() : null),
        receipt: dto.receipt || null,
        verificationStatus: 'PENDING_VERIFICATION',
        txnId: `VBT-${randomUUID().slice(0, 8).toUpperCase()}`,
        status: 'PENDING',
      },
    });
    return {
      success: true,
      id: donation.id,
      txnId: donation.txnId,
      status: donation.status,
      verificationStatus: donation.verificationStatus,
      message: hasProof
        ? `Payment reference ${donation.txnId} recorded and queued for manual verification & authorization.`
        : 'Reference stored. Complete your mobile or bank payment and provide TrxID for manual verification.',
    };
  }

  createApplication(dto: ApplicationDto) {
    return this.prisma.application
      .create({
        data: {
          type: dto.type,
          fullName: dto.fullName,
          email: dto.email.toLowerCase(),
          phone: dto.phone,
          address: dto.address,
          data: (dto.data as object) ?? undefined,
        },
      })
      .then((app) => ({
        success: true,
        id: app.id,
        status: app.status,
        message: 'Application received. Our team will contact you shortly.',
      }));
  }
}
