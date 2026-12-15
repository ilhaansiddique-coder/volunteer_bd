import { BadRequestException } from '@nestjs/common';
import type { PrismaService } from '../database/prisma.service';

export interface PaymentAccountConfig {
  id: string;
  category: 'MOBILE_BANKING' | 'BANK_TRANSFER' | 'CASH';
  provider: string;
  accountTitle: string;
  accountNumber: string;
  accountType?: string;
  branchName?: string;
  routingNumber?: string;
  transferRails?: string;
  instructionsEn?: string;
  instructionsBn?: string;
  enabled: boolean;
}

export const DEFAULT_PAYMENT_ACCOUNTS: PaymentAccountConfig[] = [
  {
    id: 'bkash-merchant',
    category: 'MOBILE_BANKING',
    provider: 'bKash',
    accountTitle: 'Volunteer Bangladesh Trust',
    accountNumber: '01970534363',
    accountType: 'Merchant / Payment',
    instructionsEn: 'Open bKash app -> Payment or Send Money -> Enter account number -> Copy the TrxID & upload screenshot.',
    instructionsBn: 'বিকাশ অ্যাপ থেকে Payment বা Send Money করুন এবং TrxID ও স্ক্রিনশট আপলোড করুন।',
    enabled: true,
  },
  {
    id: 'nagad-wallet',
    category: 'MOBILE_BANKING',
    provider: 'Nagad',
    accountTitle: 'Volunteer Bangladesh Trust',
    accountNumber: '01970534363',
    accountType: 'Personal / Send Money',
    instructionsEn: 'Send money via Nagad app or *167# -> Save the TxnID & upload receipt screenshot.',
    instructionsBn: 'নগদ অ্যাপ বা *167# দিয়ে টাকা পাঠান এবং TxnID ও রসিদ আপলোড করুন।',
    enabled: true,
  },
  {
    id: 'rocket-dbbl',
    category: 'MOBILE_BANKING',
    provider: 'Rocket (DBBL)',
    accountTitle: 'Volunteer Bangladesh Trust',
    accountNumber: '01970534363-0',
    accountType: 'Personal / Mobile Account',
    instructionsEn: 'Send via Dutch-Bangla Rocket app -> Save Transaction ID & screenshot.',
    instructionsBn: 'ডাচ-বাংলা রকেট অ্যাপের মাধ্যমে পাঠান এবং ট্রানজেকশন আইডি দিন।',
    enabled: true,
  },
  {
    id: 'upay-wallet',
    category: 'MOBILE_BANKING',
    provider: 'Upay',
    accountTitle: 'Volunteer Bangladesh Trust',
    accountNumber: '01970534363',
    accountType: 'Personal Wallet',
    instructionsEn: 'Transfer via Upay app -> Enter Transaction ID & attach confirmation.',
    instructionsBn: 'উপায় অ্যাপে টাকা পাঠিয়ে ট্রানজেকশন আইডি ও স্ক্রিনশট দিন।',
    enabled: true,
  },
  {
    id: 'prime-bank-rtgs',
    category: 'BANK_TRANSFER',
    provider: 'Islami Bank PLC',
    accountTitle: 'Volunteer Bangladesh Trust (Welfare Account)',
    accountNumber: '120215000088',
    accountType: 'Current / Welfare Account',
    branchName: 'Uttara Branch, Dhaka',
    routingNumber: '170260413',
    transferRails:
      'NPSB (Instant) / BEFTN / RTGS / Bank Deposit / NPSB (Instant 24 / 7) / NPSB (Instant 24 / 7) / NPSB (Instant 24 / 7) / NPSB (Instant 24/7)',
    instructionsEn:
      'Transfer via NPSB (Instant), RTGS, BEFTN or branch deposit from any bank in Bangladesh, then enter Bank Reference/UTR & upload slip.',
    instructionsBn:
      'যেকোনো ব্যাংক থেকে NPSB (তাৎক্ষণিক), RTGS বা BEFTN এর মাধ্যমে পাঠিয়ে রেফারেন্স নম্বর ও স্লিপ আপলোড করুন।',
    enabled: true,
  },
];

export function isValidPaymentReceipt(receipt?: string): boolean {
  if (!receipt) return true;
  if (!/^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/.test(receipt)) return false;
  return receipt.length <= 6_000_000;
}

export async function assertTrxIdNotAlreadyAuthorized(
  prisma: PrismaService,
  rawTrxId?: string | null,
) {
  const trxId = rawTrxId?.trim();
  if (!trxId) return;

  const [dupDon, dupReg, dupMem, dupMemPay] = await Promise.all([
    prisma.donation.findFirst({
      where: { paymentTrxId: { equals: trxId, mode: 'insensitive' }, verificationStatus: 'AUTHORIZED' },
      select: { id: true },
    }),
    prisma.registration.findFirst({
      where: { bkashTrxId: { equals: trxId, mode: 'insensitive' }, verificationStatus: 'AUTHORIZED' },
      select: { id: true },
    }),
    prisma.member.findFirst({
      where: { trxId: { equals: trxId, mode: 'insensitive' }, verificationStatus: 'AUTHORIZED' },
      select: { id: true },
    }),
    prisma.memberPayment.findFirst({
      where: { trxId: { equals: trxId, mode: 'insensitive' }, verificationStatus: 'AUTHORIZED' },
      select: { id: true },
    }),
  ]);

  if (dupDon || dupReg || dupMem || dupMemPay) {
    throw new BadRequestException(
      `Transaction / Reference ID "${trxId}" has already been verified and authorized on another payment.`,
    );
  }
}

export function computeMemberBillingCycle(categoryKey?: string | null): 'MONTHLY' | 'ANNUAL' | 'LIFETIME' {
  return String(categoryKey || '').toLowerCase() === 'lifetime' ? 'LIFETIME' : 'ANNUAL';
}

export function computeMemberValidityWindow(
  currentValidUntil: Date | null | undefined,
  billingCycle: string | null | undefined,
  paidAt: Date = new Date(),
): {
  billingCycle: 'MONTHLY' | 'ANNUAL' | 'LIFETIME';
  periodStart: Date;
  periodEnd: Date | null;
  validUntil: Date | null;
  periodLabel: string;
} {
  if (billingCycle === 'LIFETIME') {
    return {
      billingCycle: 'LIFETIME',
      periodStart: paidAt,
      periodEnd: null,
      validUntil: null,
      periodLabel: 'Lifetime',
    };
  }
  const periodStart =
    currentValidUntil && currentValidUntil.getTime() > paidAt.getTime()
      ? new Date(currentValidUntil)
      : new Date(paidAt);
  const periodEnd = new Date(periodStart);
  if (billingCycle === 'MONTHLY') {
    periodEnd.setMonth(periodEnd.getMonth() + 1);
    return {
      billingCycle: 'MONTHLY',
      periodStart,
      periodEnd,
      validUntil: periodEnd,
      periodLabel: periodStart.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
    };
  }
  periodEnd.setFullYear(periodEnd.getFullYear() + 1);
  return {
    billingCycle: 'ANNUAL',
    periodStart,
    periodEnd,
    validUntil: periodEnd,
    periodLabel: `${periodStart.getFullYear()}–${periodEnd.getFullYear()}`,
  };
}
