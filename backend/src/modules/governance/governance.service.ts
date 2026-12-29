import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../../database/audit.service';
import { AdminTokenPayload } from '../admin/admin.guard';

export type CommitteeType = 'central' | 'district-upazila' | 'previous';
export type CollectionType = 'publications' | 'achievements' | 'policies';

export interface CommitteeMemberRecord {
  id: string;
  name: string;
  designation: string;
  designationBn?: string;
  email?: string;
  phone?: string;
  organization?: string;
  area?: string;
  tenure?: string;
  photo?: string | null;
  memberDbId?: string;
  districtId?: string;
  stationId?: string;
  displayOrder: number;
  createdAt: string;
}

export interface CollectionItemRecord {
  id: string;
  titleEn: string;
  titleBn?: string;
  descriptionEn?: string;
  descriptionBn?: string;
  category?: string;
  publishedDate?: string;
  fileData?: string | null;
  fileName?: string | null;
  fileMime?: string | null;
  displayOrder: number;
  createdAt: string;
}

const COMMITTEE_KEYS: Record<CommitteeType, string> = {
  central: 'committeeCentral',
  'district-upazila': 'committeeDistrictUpazila',
  previous: 'committeePrevious',
};

const COLLECTION_KEYS: Record<CollectionType, string> = {
  publications: 'publicationsBrochures',
  achievements: 'achievementsStories',
  policies: 'policiesGuidelines',
};

function isValidPhoto(val?: string | null): boolean {
  if (!val) return true;
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(val)) return false;
  return val.length <= 3_500_000;
}

function isValidAttachment(val?: string | null): boolean {
  if (!val) return true;
  if (!/^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/.test(val)) return false;
  return val.length <= 12_000_000;
}

@Injectable()
export class GovernanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private committeeKey(type: string): string {
    const key = COMMITTEE_KEYS[type as CommitteeType];
    if (!key) throw new BadRequestException(`Unknown committee type: ${type}`);
    return key;
  }

  private collectionKey(type: string): string {
    const key = COLLECTION_KEYS[type as CollectionType];
    if (!key) throw new BadRequestException(`Unknown collection type: ${type}`);
    return key;
  }

  private async readList<T>(key: string): Promise<T[]> {
    const setting = await this.prisma.siteSetting.findUnique({ where: { key } });
    return Array.isArray(setting?.value) ? (setting!.value as unknown as T[]) : [];
  }

  private async writeList<T>(key: string, items: T[]): Promise<void> {
    await this.prisma.siteSetting.upsert({
      where: { key },
      create: { key, value: items as unknown as Prisma.InputJsonValue },
      update: { value: items as unknown as Prisma.InputJsonValue },
    });
  }

  async listCommittee(type: string): Promise<CommitteeMemberRecord[]> {
    const key = this.committeeKey(type);
    const items = await this.readList<CommitteeMemberRecord>(key);
    const sorted = items.sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.name.localeCompare(b.name),
    );
    const memberIds = Array.from(
      new Set(sorted.map((i) => i.memberDbId).filter((v): v is string => Boolean(v))),
    );
    if (memberIds.length === 0) return sorted;
    const members = await this.prisma.member.findMany({
      where: { id: { in: memberIds } },
      select: {
        id: true,
        fullName: true,
        email: true,
        mobile: true,
        institution: true,
        photo: true,
        user: {
          select: { email: true, phone: true, photo: true, institution: true },
        },
      },
    });
    const memberMap = new Map(members.map((m) => [m.id, m]));
    return sorted.map((item) => {
      const m = item.memberDbId ? memberMap.get(item.memberDbId) : undefined;
      if (!m) return item;
      return {
        ...item,
        name: item.name || m.fullName,
        email: item.email || m.user?.email || m.email || undefined,
        phone: item.phone || m.user?.phone || m.mobile || undefined,
        organization:
          item.organization || m.institution || m.user?.institution || undefined,
        photo: item.photo || m.photo || m.user?.photo || null,
      };
    });
  }

  private async assertMemberExists(memberDbId?: string) {
    if (!memberDbId) return;
    const member = await this.prisma.member.findUnique({
      where: { id: memberDbId },
      select: { id: true },
    });
    if (!member) throw new BadRequestException('Selected member was not found.');
  }

  async createCommitteeMember(
    type: string,
    body: Partial<CommitteeMemberRecord>,
    admin: AdminTokenPayload,
  ): Promise<CommitteeMemberRecord> {
    const key = this.committeeKey(type);
    const name = String(body.name || '').trim();
    const designation = String(body.designation || '').trim();
    if (!name || !designation) {
      throw new BadRequestException('Name and designation are required.');
    }
    if (body.photo && !isValidPhoto(body.photo)) {
      throw new BadRequestException('Photo must be a PNG, JPEG, or WebP image under 2.5 MB.');
    }
    await this.assertMemberExists(body.memberDbId);
    const items = await this.readList<CommitteeMemberRecord>(key);
    const entry: CommitteeMemberRecord = {
      id: randomUUID(),
      name,
      designation,
      designationBn: body.designationBn?.trim() || undefined,
      email: body.email?.trim() || undefined,
      phone: body.phone?.trim() || undefined,
      organization: body.organization?.trim() || undefined,
      area: body.area?.trim() || undefined,
      tenure: body.tenure?.trim() || undefined,
      photo: body.photo || null,
      memberDbId: body.memberDbId || undefined,
      districtId: body.districtId || undefined,
      stationId: body.stationId || undefined,
      displayOrder: Number.isFinite(Number(body.displayOrder))
        ? Math.max(0, Math.trunc(Number(body.displayOrder)))
        : items.length,
      createdAt: new Date().toISOString(),
    };
    await this.writeList(key, [...items, entry]);
    await this.auditService.log(admin, {
      action: 'CREATE',
      targetType: `Committee:${type}`,
      targetId: entry.id,
      summary: `Added ${entry.name} (${entry.designation}) to ${type} committee`,
    });
    return entry;
  }

  async updateCommitteeMember(
    type: string,
    id: string,
    body: Partial<CommitteeMemberRecord> & { removePhoto?: boolean },
    admin: AdminTokenPayload,
  ): Promise<CommitteeMemberRecord> {
    const key = this.committeeKey(type);
    const items = await this.readList<CommitteeMemberRecord>(key);
    const idx = items.findIndex((i) => i.id === id);
    if (idx < 0) throw new NotFoundException('Committee member not found.');
    if (body.photo && !isValidPhoto(body.photo)) {
      throw new BadRequestException('Photo must be a PNG, JPEG, or WebP image under 2.5 MB.');
    }
    await this.assertMemberExists(body.memberDbId);
    const current = items[idx];
    const updated: CommitteeMemberRecord = {
      ...current,
      name: body.name !== undefined ? String(body.name).trim() || current.name : current.name,
      designation:
        body.designation !== undefined
          ? String(body.designation).trim() || current.designation
          : current.designation,
      designationBn:
        body.designationBn !== undefined
          ? body.designationBn.trim() || undefined
          : current.designationBn,
      email: body.email !== undefined ? body.email.trim() || undefined : current.email,
      phone: body.phone !== undefined ? body.phone.trim() || undefined : current.phone,
      organization:
        body.organization !== undefined
          ? body.organization.trim() || undefined
          : current.organization,
      area: body.area !== undefined ? body.area.trim() || undefined : current.area,
      tenure: body.tenure !== undefined ? body.tenure.trim() || undefined : current.tenure,
      photo: body.removePhoto ? null : body.photo !== undefined ? body.photo : current.photo,
      memberDbId:
        body.memberDbId !== undefined ? body.memberDbId || undefined : current.memberDbId,
      districtId:
        body.districtId !== undefined ? body.districtId || undefined : current.districtId,
      stationId:
        body.stationId !== undefined ? body.stationId || undefined : current.stationId,
      displayOrder:
        body.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))
          ? Math.max(0, Math.trunc(Number(body.displayOrder)))
          : current.displayOrder,
    };
    const next = [...items];
    next[idx] = updated;
    await this.writeList(key, next);
    await this.auditService.log(admin, {
      action: 'UPDATE',
      targetType: `Committee:${type}`,
      targetId: id,
      summary: `Updated ${updated.name} in ${type} committee`,
    });
    return updated;
  }

  async deleteCommitteeMember(type: string, id: string, admin: AdminTokenPayload) {
    const key = this.committeeKey(type);
    const items = await this.readList<CommitteeMemberRecord>(key);
    const existing = items.find((i) => i.id === id);
    if (!existing) throw new NotFoundException('Committee member not found.');
    await this.writeList(
      key,
      items.filter((i) => i.id !== id),
    );
    await this.auditService.log(admin, {
      action: 'DELETE',
      targetType: `Committee:${type}`,
      targetId: id,
      summary: `Removed ${existing.name} from ${type} committee`,
    });
    return { deleted: true };
  }

  async moveCommitteeMember(
    type: string,
    id: string,
    targetType: string,
    tenure: string | undefined,
    admin: AdminTokenPayload,
  ): Promise<CommitteeMemberRecord> {
    const sourceKey = this.committeeKey(type);
    const targetKey = this.committeeKey(targetType);
    if (sourceKey === targetKey) {
      throw new BadRequestException('Source and target committees are the same.');
    }
    const sourceItems = await this.readList<CommitteeMemberRecord>(sourceKey);
    const idx = sourceItems.findIndex((i) => i.id === id);
    if (idx < 0) throw new NotFoundException('Committee member not found.');
    const [entry] = sourceItems.splice(idx, 1);
    const moved: CommitteeMemberRecord = {
      ...entry,
      tenure: tenure?.trim() || entry.tenure,
      displayOrder: 0,
    };
    const targetItems = await this.readList<CommitteeMemberRecord>(targetKey);
    moved.displayOrder = targetItems.reduce(
      (max, i) => Math.max(max, (i.displayOrder ?? 0) + 1),
      0,
    );
    await this.writeList(sourceKey, sourceItems);
    await this.writeList(targetKey, [...targetItems, moved]);
    await this.auditService.log(admin, {
      action: 'UPDATE',
      targetType: `Committee:${type}`,
      targetId: id,
      summary: `Moved ${entry.name} from ${type} to ${targetType} committee`,
    });
    return moved;
  }

  async listCollection(type: string): Promise<CollectionItemRecord[]> {
    const key = this.collectionKey(type);
    const items = await this.readList<CollectionItemRecord>(key);
    return items.sort(
      (a, b) =>
        (a.displayOrder ?? 0) - (b.displayOrder ?? 0) ||
        (b.publishedDate || '').localeCompare(a.publishedDate || '') ||
        a.titleEn.localeCompare(b.titleEn),
    );
  }

  async createCollectionItem(
    type: string,
    body: Partial<CollectionItemRecord>,
    admin: AdminTokenPayload,
  ): Promise<CollectionItemRecord> {
    const key = this.collectionKey(type);
    const titleEn = String(body.titleEn || '').trim();
    if (!titleEn) throw new BadRequestException('Title (English) is required.');
    if (body.fileData && !isValidAttachment(body.fileData)) {
      throw new BadRequestException('File must be a PDF, PNG, JPEG, or WebP under 8 MB.');
    }
    const items = await this.readList<CollectionItemRecord>(key);
    const entry: CollectionItemRecord = {
      id: randomUUID(),
      titleEn,
      titleBn: body.titleBn?.trim() || undefined,
      descriptionEn: body.descriptionEn?.trim() || undefined,
      descriptionBn: body.descriptionBn?.trim() || undefined,
      category: body.category?.trim() || undefined,
      publishedDate: body.publishedDate?.trim() || undefined,
      fileData: body.fileData || null,
      fileName: body.fileName?.trim() || null,
      fileMime: body.fileMime?.trim() || null,
      displayOrder: Number.isFinite(Number(body.displayOrder))
        ? Math.max(0, Math.trunc(Number(body.displayOrder)))
        : items.length,
      createdAt: new Date().toISOString(),
    };
    await this.writeList(key, [...items, entry]);
    await this.auditService.log(admin, {
      action: 'CREATE',
      targetType: `Collection:${type}`,
      targetId: entry.id,
      summary: `Added "${entry.titleEn}" to ${type}`,
    });
    return entry;
  }

  async updateCollectionItem(
    type: string,
    id: string,
    body: Partial<CollectionItemRecord> & { removeFile?: boolean },
    admin: AdminTokenPayload,
  ): Promise<CollectionItemRecord> {
    const key = this.collectionKey(type);
    const items = await this.readList<CollectionItemRecord>(key);
    const idx = items.findIndex((i) => i.id === id);
    if (idx < 0) throw new NotFoundException('Item not found.');
    if (body.fileData && !isValidAttachment(body.fileData)) {
      throw new BadRequestException('File must be a PDF, PNG, JPEG, or WebP under 8 MB.');
    }
    const current = items[idx];
    const updated: CollectionItemRecord = {
      ...current,
      titleEn:
        body.titleEn !== undefined ? String(body.titleEn).trim() || current.titleEn : current.titleEn,
      titleBn: body.titleBn !== undefined ? body.titleBn.trim() || undefined : current.titleBn,
      descriptionEn:
        body.descriptionEn !== undefined
          ? body.descriptionEn.trim() || undefined
          : current.descriptionEn,
      descriptionBn:
        body.descriptionBn !== undefined
          ? body.descriptionBn.trim() || undefined
          : current.descriptionBn,
      category: body.category !== undefined ? body.category.trim() || undefined : current.category,
      publishedDate:
        body.publishedDate !== undefined
          ? body.publishedDate.trim() || undefined
          : current.publishedDate,
      fileData: body.removeFile
        ? null
        : body.fileData !== undefined
          ? body.fileData
          : current.fileData,
      fileName: body.removeFile
        ? null
        : body.fileName !== undefined
          ? body.fileName
          : current.fileName,
      fileMime: body.removeFile
        ? null
        : body.fileMime !== undefined
          ? body.fileMime
          : current.fileMime,
      displayOrder:
        body.displayOrder !== undefined && Number.isFinite(Number(body.displayOrder))
          ? Math.max(0, Math.trunc(Number(body.displayOrder)))
          : current.displayOrder,
    };
    const next = [...items];
    next[idx] = updated;
    await this.writeList(key, next);
    await this.auditService.log(admin, {
      action: 'UPDATE',
      targetType: `Collection:${type}`,
      targetId: id,
      summary: `Updated "${updated.titleEn}" in ${type}`,
    });
    return updated;
  }

  async deleteCollectionItem(type: string, id: string, admin: AdminTokenPayload) {
    const key = this.collectionKey(type);
    const items = await this.readList<CollectionItemRecord>(key);
    const existing = items.find((i) => i.id === id);
    if (!existing) throw new NotFoundException('Item not found.');
    await this.writeList(
      key,
      items.filter((i) => i.id !== id),
    );
    await this.auditService.log(admin, {
      action: 'DELETE',
      targetType: `Collection:${type}`,
      targetId: id,
      summary: `Deleted "${existing.titleEn}" from ${type}`,
    });
    return { deleted: true };
  }
}
