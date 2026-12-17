import { ServiceUnavailableException } from "@nestjs/common";
import { createTransport } from "nodemailer";
import { AuthService } from "./auth.service";
import { ConfigService } from "../../config/config.service";
import { PrismaService } from "../../database/prisma.service";
import { AuditService } from "../../database/audit.service";

jest.mock("nodemailer", () => ({ createTransport: jest.fn() }));

describe("AuthService", () => {
  const audit = { log: jest.fn() } as unknown as AuditService;

  beforeEach(() => jest.clearAllMocks());

  it("does not expose reset tokens in production when SMTP is unavailable", async () => {
    const findUnique = jest.fn();
    const prisma = { user: { findUnique } } as unknown as PrismaService;
    const config = {
      getOrNull: jest.fn().mockReturnValue(null),
      isProduction: true,
    } as unknown as ConfigService;
    const service = new AuthService(prisma, {} as never, config, audit);

    await expect(
      service.forgotPassword("member@example.org"),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("sends an expiring reset link through configured SMTP without returning the token", async () => {
    const sendMail = jest.fn().mockResolvedValue({});
    (createTransport as jest.Mock).mockReturnValue({ sendMail });
    const user = { id: "user-1", email: "member@example.org" };
    const transaction = jest.fn().mockResolvedValue([]);
    const prisma = {
      user: { findUnique: jest.fn().mockResolvedValue(user) },
      passwordResetToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        create: jest.fn().mockResolvedValue({ id: "token-1" }),
      },
      $transaction: transaction,
    } as unknown as PrismaService;
    const values: Record<string, string> = {
      SMTP_HOST: "mail.example.org",
      SMTP_USER: "mailer@example.org",
      SMTP_PASS: "not-a-real-secret",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_FROM: "VBT <mailer@example.org>",
      FRONTEND_URL: "https://volunteerbd.example",
    };
    const config = {
      getOrNull: jest.fn((key: string) => values[key] ?? null),
      isProduction: true,
    } as unknown as ConfigService;
    const service = new AuthService(prisma, {} as never, config, audit);

    const result = await service.forgotPassword(user.email);

    expect(result).toMatchObject({ success: true, delivery: "email" });
    expect(result).not.toHaveProperty("resetToken");
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: user.email,
        text: expect.stringContaining(
          "https://volunteerbd.example/reset-password?email=",
        ),
      }),
    );
    expect(sendMail.mock.calls[0][0].text).toContain("&token=");
  });

  it("updates both site and admin passwords when a reset token is used", async () => {
    const userUpdate = jest.fn().mockResolvedValue({});
    const adminUpdateMany = jest.fn().mockResolvedValue({ count: 1 });
    const tokenUpdate = jest.fn().mockResolvedValue({});
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: "user-1",
          email: "admin@example.org",
        }),
        update: userUpdate,
      },
      admin: { updateMany: adminUpdateMany },
      passwordResetToken: {
        findFirst: jest.fn().mockResolvedValue({
          id: "token-1",
          expiresAt: new Date(Date.now() + 60_000),
        }),
        update: tokenUpdate,
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
      $transaction: jest.fn().mockResolvedValue([]),
    } as unknown as PrismaService;
    const service = new AuthService(
      prisma,
      {} as never,
      { getOrNull: jest.fn() } as unknown as ConfigService,
      audit,
    );

    await expect(
      service.resetPassword({
        email: "admin@example.org",
        token: "valid-reset-token",
        newPassword: "new-secure-password",
      }),
    ).resolves.toMatchObject({ success: true });

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user-1" },
        data: { passwordHash: expect.any(String) },
      }),
    );
    expect(adminUpdateMany).toHaveBeenCalledWith({
      where: { email: "admin@example.org" },
      data: { passwordHash: expect.any(String) },
    });
    expect(tokenUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "token-1" },
        data: { usedAt: expect.any(Date) },
      }),
    );
  });

  it("updates the linked admin account when a user email changes", async () => {
    const updatedUser = {
      id: "user-1",
      email: "new@example.org",
      name: "Site Admin",
      phone: "01700000000",
      role: "ADMIN",
      passwordHash: "stored-hash",
    };
    const tx = {
      user: { update: jest.fn().mockResolvedValue(updatedUser) },
      admin: { upsert: jest.fn(), delete: jest.fn() },
    };
    const prisma = {
      user: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({
            id: "user-1",
            email: "old@example.org",
            name: "Site Admin",
            phone: "01700000000",
            role: "ADMIN",
            passwordHash: "stored-hash",
          })
          .mockResolvedValueOnce(null),
      },
      admin: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({
            id: "admin-1",
            email: "old@example.org",
            role: "ADMIN",
          })
          .mockResolvedValueOnce(null),
      },
      $transaction: jest.fn((callback: (client: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const config = { getOrNull: jest.fn() } as unknown as ConfigService;
    const service = new AuthService(prisma, {} as never, config, audit);

    await service.adminUpdateUser(
      "user-1",
      {
        name: "Site Admin",
        email: "new@example.org",
        phone: "01700000000",
        role: "ADMIN",
      },
      { sub: "root-admin", email: "root@example.org", role: "SUPER_ADMIN" },
    );

    expect(tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: "new@example.org" }),
      }),
    );
    expect(tx.admin.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { email: "new@example.org" },
      }),
    );
    expect(tx.admin.delete).toHaveBeenCalledWith({ where: { id: "admin-1" } });
  });
});
