import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../../database/audit.service';
import { PrismaService } from '../../database/prisma.service';
import type { AdminTokenPayload } from '../admin/admin.guard';
import type { NavigationMenuUpsertDto } from './navigation.dto';
import type { PageFormBlock } from './page-layout';
import { findPageFormBlock, validatePageLayout } from './page-layout';
import { buildPartnerApplicationLayout } from './partner-application-layout';
import type { PageFormSubmissionUpdateDto } from './page-layout.dto';

type TreeItem = {
  id: string;
  parentId: string | null;
  order: number;
  createdAt: Date;
  page: { slug: string } | null;
};

export type NavigationTreeNode<T extends TreeItem = TreeItem> = T & {
  children: NavigationTreeNode<T>[];
};

type CountedTreeItem = TreeItem & {
  href: string | null;
  _count: { children: number };
};

type PublicNavigationNode<T extends CountedTreeItem> = Omit<T, '_count'> & {
  isGroup: boolean;
  children: PublicNavigationNode<T>[];
};

function toPrismaJsonValue(value: unknown): Prisma.InputJsonValue {
  if (value === null) throw new BadRequestException('Page layout cannot contain null values');
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) return value.map(toPrismaJsonValue);
  if (typeof value === 'object') {
    const result: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, child] of Object.entries(value)) {
      result[key] = child === null ? null : toPrismaJsonValue(child);
    }
    return result;
  }
  throw new BadRequestException('Page layout contains an unsupported value');
}

function validateFormAnswers(
  form: PageFormBlock,
  answers: Record<string, unknown>,
): Prisma.InputJsonObject {
  const allowedKeys = new Set(form.fields.map((field) => field.key));
  const unexpectedKey = Object.keys(answers).find((key) => !allowedKeys.has(key));
  if (unexpectedKey) throw new BadRequestException(`Unexpected form field "${unexpectedKey}"`);

  const cleanAnswers: Record<string, Prisma.InputJsonValue> = {};
  for (const field of form.fields) {
    const value = answers[field.key];
    if (value === undefined || value === null || value === '') {
      if (field.required) {
        throw new BadRequestException(`"${field.labelEn}" is required`);
      }
      cleanAnswers[field.key] = '';
      continue;
    }
    if (typeof value !== 'string') {
      throw new BadRequestException(`"${field.labelEn}" must be text`);
    }
    const cleanValue = value.trim();
    if (cleanValue.length > field.maxLength) {
      throw new BadRequestException(`"${field.labelEn}" is too long`);
    }
    if (field.required && !cleanValue) {
      throw new BadRequestException(`"${field.labelEn}" is required`);
    }
    if (field.type === 'email' && cleanValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanValue)) {
      throw new BadRequestException(`"${field.labelEn}" must be a valid email address`);
    }
    const allowedOptions = field.options?.map((option) =>
      typeof option === 'string' ? option : option.value,
    );
    if (field.type === 'select' && cleanValue && !allowedOptions?.includes(cleanValue)) {
      throw new BadRequestException(`"${field.labelEn}" has an invalid selection`);
    }
    cleanAnswers[field.key] = cleanValue;
  }
  return cleanAnswers;
}

export function buildNavigationTree<T extends TreeItem>(
  items: T[],
): NavigationTreeNode<T>[] {
  const nodes = new Map<string, NavigationTreeNode<T>>();
  for (const item of items) nodes.set(item.id, { ...item, children: [] });

  const roots: NavigationTreeNode<T>[] = [];
  for (const item of items) {
    const node = nodes.get(item.id)!;
    if (item.parentId) {
      nodes.get(item.parentId)?.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

function toPublicTree<T extends CountedTreeItem>(
  nodes: NavigationTreeNode<T>[],
): PublicNavigationNode<T>[] {
  return nodes.flatMap((node) => {
    const children = toPublicTree(node.children);
    const { _count, ...menu } = node;
    const isGroup = _count.children > 0;
    if (isGroup && children.length === 0) return [];
    return [{
      ...menu,
      isGroup,
      href: isGroup ? null : node.href,
      page: isGroup ? null : node.page,
      children,
    }];
  });
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function requireSlug(value: string): string {
  const slug = toSlug(value);
  if (!slug || slug.length > 120) {
    throw new BadRequestException('Enter an English page URL slug using letters, numbers, and hyphens');
  }
  return slug;
}

async function uniquePageSlug(
  tx: Prisma.TransactionClient,
  baseSlug: string,
): Promise<string> {
  let slug = baseSlug;
  let suffix = 2;
  while (await tx.navigationPage.findUnique({ where: { slug }, select: { id: true } })) {
    const tail = `-${suffix++}`;
    slug = `${baseSlug.slice(0, 120 - tail.length)}${tail}`;
  }
  return slug;
}

function labelKey(value: string | null | undefined): string | null {
  return value?.trim().toLowerCase() || null;
}

function uniqueViolationMessage(error: unknown): string | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return null;
  }
  const target = error.meta?.target;
  const fields = Array.isArray(target) ? target.join(' ') : String(target ?? '');
  return fields.includes('labelEnKey') || fields.includes('labelBnKey')
    ? 'A navigation menu with this English or Bengali label already exists'
    : 'A page with this URL slug already exists';
}

@Injectable()
export class NavigationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async publicTree() {
    const items = await this.prisma.navigationMenu.findMany({
      where: { enabled: true },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: {
        page: { select: { slug: true } },
        _count: { select: { children: true } },
      },
    });
    return toPublicTree(buildNavigationTree(items));
  }

  adminList() {
    return this.prisma.navigationMenu.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      include: { page: true },
    });
  }

  async adminPage(menuId: string) {
    const page = await this.prisma.navigationPage.findUnique({
      where: { navigationMenuId: menuId },
      include: { navigationMenu: { select: { _count: { select: { children: true } } } } },
    });
    if (!page) throw new NotFoundException('Navigation page not found');
    if (page.navigationMenu._count.children > 0) {
      throw new ConflictException('Parent menus are groups and do not have editable pages');
    }
    return page;
  }

  async savePageLayout(
    menuId: string,
    layout: unknown,
    actor?: AdminTokenPayload,
  ) {
    try {
      validatePageLayout(layout);
    } catch (error) {
      if (error instanceof Error) throw new BadRequestException(error.message);
      throw error;
    }
    const page = await this.adminPage(menuId);
    const updated = await this.prisma.navigationPage.update({
      where: { id: page.id },
      data: { draftLayout: toPrismaJsonValue(layout) },
    });
    await this.auditService.log(actor, {
      action: 'NAVIGATION_PAGE_DRAFT_UPDATE',
      targetType: 'NavigationPage',
      targetId: page.slug,
      summary: `Saved draft layout for navigation page "${page.titleEn}"`,
    });
    return updated;
  }

  async publishPageLayout(menuId: string, actor?: AdminTokenPayload) {
    const page = await this.adminPage(menuId);
    if (!page.draftLayout) throw new BadRequestException('Save a page layout before publishing');
    const draftLayout = page.draftLayout;
    try {
      validatePageLayout(draftLayout);
    } catch (error) {
      if (error instanceof Error) throw new BadRequestException(error.message);
      throw error;
    }
    const updated = await this.prisma.navigationPage.update({
      where: { id: page.id },
      data: {
        publishedLayout: toPrismaJsonValue(draftLayout),
        publishedAt: new Date(),
      },
    });
    await this.auditService.log(actor, {
      action: 'NAVIGATION_PAGE_PUBLISH',
      targetType: 'NavigationPage',
      targetId: page.slug,
      summary: `Published navigation page "${page.titleEn}"`,
    });
    return updated;
  }

  async publicPage(slug: string) {
    const page = await this.prisma.navigationPage.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleBn: true,
        bodyEn: true,
        bodyBn: true,
        publishedLayout: true,
        publishedAt: true,
        navigationMenu: {
          select: {
            enabled: true,
            parentId: true,
            _count: { select: { children: true } },
          },
        },
      },
    });
    if (
      !page ||
      page.navigationMenu._count.children > 0 ||
      !(await this.isVisible(page.navigationMenu))
    ) {
      throw new NotFoundException('Page not found');
    }
    return page;
  }

  async submitPageForm(slug: string, blockId: string, answers: Record<string, unknown>) {
    const page = await this.publicPage(slug);
    if (!page.publishedLayout) throw new NotFoundException('Form not found');
    try {
      validatePageLayout(page.publishedLayout);
    } catch (error) {
      if (error instanceof Error) {
        throw new InternalServerErrorException('Published page layout is invalid');
      }
      throw error;
    }
    const form = findPageFormBlock(page.publishedLayout, blockId);
    if (!form) throw new NotFoundException('Form not found');
    const cleanAnswers = validateFormAnswers(form, answers);
    await this.prisma.navigationFormSubmission.create({
      data: {
        navigationPageId: page.id,
        blockId,
        answers: cleanAnswers,
      },
    });
    return { success: true };
  }

  adminFormSubmissions(slug?: string) {
    return this.prisma.navigationFormSubmission.findMany({
      where: slug ? { navigationPage: { is: { slug } } } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        navigationPage: {
          select: { slug: true, titleEn: true, titleBn: true, publishedLayout: true },
        },
      },
    });
  }

  async updateFormSubmission(
    id: string,
    dto: PageFormSubmissionUpdateDto,
    actor?: AdminTokenPayload,
  ) {
    const existing = await this.prisma.navigationFormSubmission.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Form submission not found');
    const updated = await this.prisma.navigationFormSubmission.update({
      where: { id },
      data: {
        status: dto.status ?? existing.status,
        adminNote:
          dto.adminNote === undefined ? existing.adminNote : dto.adminNote?.trim() || null,
      },
    });
    await this.auditService.log(actor, {
      action: 'NAVIGATION_FORM_SUBMISSION_UPDATE',
      targetType: 'NavigationFormSubmission',
      targetId: id,
      summary: `Updated page form submission status to "${updated.status}"`,
    });
    return updated;
  }

  async removeFormSubmission(id: string, actor?: AdminTokenPayload) {
    const existing = await this.prisma.navigationFormSubmission.findUnique({
      where: { id },
      include: { navigationPage: { select: { titleEn: true, slug: true } } },
    });
    if (!existing) throw new NotFoundException('Form submission not found');
    await this.prisma.navigationFormSubmission.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'NAVIGATION_FORM_SUBMISSION_DELETE',
      targetType: 'NavigationFormSubmission',
      targetId: id,
      summary: `Deleted form submission for page "${existing.navigationPage.titleEn}" (${existing.navigationPage.slug})`,
    });
    return { success: true };
  }

  private async isVisible(menu: { enabled: boolean; parentId: string | null }) {
    if (!menu.enabled) return false;
    let parentId = menu.parentId;
    while (parentId) {
      const parent = await this.prisma.navigationMenu.findUnique({
        where: { id: parentId },
        select: { enabled: true, parentId: true },
      });
      if (!parent || !parent.enabled) return false;
      parentId = parent.parentId;
    }
    return true;
  }

  async create(dto: NavigationMenuUpsertDto, actor?: AdminTokenPayload) {
    const labelEn = dto.labelEn.trim();
    if (!labelEn) throw new BadRequestException('English menu label is required');
    const labelBn = dto.labelBn?.trim() || null;
    const requestedSlug = dto.slug?.trim();
    const baseSlug = requireSlug(requestedSlug || labelEn);
    const parentId = dto.parentId || null;

    try {
      const menu = await this.prisma.$transaction(async (tx) => {
        await this.validateParent(tx, parentId);
        await this.assertUniqueLabels(tx, labelEn, labelBn);
        const slug = requestedSlug ? baseSlug : await uniquePageSlug(tx, baseSlug);
        const sibling = await tx.navigationMenu.findFirst({
          where: { parentId },
          orderBy: { order: 'desc' },
          select: { order: true },
        });
        const order = dto.order ?? (sibling ? sibling.order + 1 : 0);
        const partnerLayout =
          slug === 'become-a-partner' ? buildPartnerApplicationLayout() : undefined;
        return tx.navigationMenu.create({
          data: {
            labelEn,
            labelEnKey: labelKey(labelEn)!,
            labelBn,
            labelBnKey: labelKey(labelBn),
            descriptionEn: dto.descriptionEn?.trim() || null,
            descriptionBn: dto.descriptionBn?.trim() || null,
            href: dto.href?.trim() || null,
            order,
            enabled: dto.enabled ?? true,
            parentId,
            page: {
              create: {
                slug,
                titleEn: labelEn,
                titleBn: dto.labelBn?.trim() || null,
                bodyEn: dto.bodyEn ?? '',
                bodyBn: dto.bodyBn ?? '',
                ...(partnerLayout
                  ? {
                      draftLayout: toPrismaJsonValue(partnerLayout),
                      publishedLayout: toPrismaJsonValue(partnerLayout),
                      publishedAt: new Date(),
                    }
                  : {}),
              },
            },
          },
          include: { page: true },
        });
      });
      await this.auditService.log(actor, {
        action: 'NAVIGATION_CREATE',
        targetType: 'NavigationMenu',
        targetId: menu.id,
        summary: `Created navigation menu "${menu.labelEn}"`,
      });
      return menu;
    } catch (error) {
      const message = uniqueViolationMessage(error);
      if (message) throw new ConflictException(message);
      throw error;
    }
  }

  async update(id: string, dto: NavigationMenuUpsertDto, actor?: AdminTokenPayload) {
    if (!dto.labelEn?.trim()) throw new BadRequestException('English menu label is required');
    const parentId = dto.parentId === undefined ? undefined : dto.parentId || null;

    try {
      const menu = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.navigationMenu.findUnique({
          where: { id },
          include: { page: true, _count: { select: { children: true } } },
        });
        if (!existing) throw new NotFoundException('Navigation menu not found');
        if (parentId !== undefined) await this.validateParent(tx, parentId, id);

        const labelEn = dto.labelEn.trim();
        const labelBn = dto.labelBn === undefined ? existing.labelBn : dto.labelBn?.trim() || null;
        await this.assertUniqueLabels(tx, labelEn, labelBn, id);
        const isGroup = existing._count.children > 0;
        const slug = dto.slug === undefined
          ? existing.page?.slug
          : requireSlug(dto.slug || labelEn);

        const updated = await tx.navigationMenu.update({
          where: { id },
          data: {
            labelEn,
            labelEnKey: labelKey(labelEn)!,
            labelBn,
            labelBnKey: labelKey(labelBn),
            descriptionEn:
              dto.descriptionEn === undefined
                ? existing.descriptionEn
                : dto.descriptionEn?.trim() || null,
            descriptionBn:
              dto.descriptionBn === undefined
                ? existing.descriptionBn
                : dto.descriptionBn?.trim() || null,
            href: dto.href === undefined ? existing.href : dto.href?.trim() || null,
            order: dto.order ?? existing.order,
            enabled: dto.enabled ?? existing.enabled,
            parentId,
            page: isGroup
              ? undefined
              : existing.page
                ? {
                    update: {
                      slug,
                      titleEn: labelEn,
                      titleBn: labelBn,
                      bodyEn: dto.bodyEn ?? existing.page.bodyEn,
                      bodyBn: dto.bodyBn ?? existing.page.bodyBn,
                    },
                  }
                : {
                    create: {
                      slug: slug ?? requireSlug(labelEn),
                      titleEn: labelEn,
                      titleBn: labelBn,
                      bodyEn: dto.bodyEn ?? '',
                      bodyBn: dto.bodyBn ?? '',
                    },
                  },
          },
          include: { page: true },
        });
        return updated;
      });
      await this.auditService.log(actor, {
        action: 'NAVIGATION_UPDATE',
        targetType: 'NavigationMenu',
        targetId: id,
        summary: `Updated navigation menu "${menu.labelEn}"`,
      });
      return menu;
    } catch (error) {
      const message = uniqueViolationMessage(error);
      if (message) throw new ConflictException(message);
      throw error;
    }
  }

  async remove(id: string, actor?: AdminTokenPayload) {
    const existing = await this.prisma.navigationMenu.findUnique({
      where: { id },
      include: { page: true },
    });
    if (!existing) throw new NotFoundException('Navigation menu not found');
    await this.prisma.navigationMenu.delete({ where: { id } });
    await this.auditService.log(actor, {
      action: 'NAVIGATION_DELETE',
      targetType: 'NavigationMenu',
      targetId: id,
      summary: `Deleted navigation menu subtree "${existing.labelEn}"`,
    });
    return { success: true };
  }

  private async validateParent(
    tx: Prisma.TransactionClient,
    parentId: string | null,
    menuId?: string,
  ) {
    if (!parentId) return;
    if (parentId === menuId) throw new BadRequestException('A menu cannot be its own parent');

    let parent = await tx.navigationMenu.findUnique({
      where: { id: parentId },
      select: { id: true, parentId: true },
    });
    if (!parent) throw new NotFoundException('Parent navigation menu not found');

    const seen = new Set<string>();
    while (parent) {
      if (parent.id === menuId) {
        throw new BadRequestException('A menu cannot be moved under one of its own descendants');
      }
      if (seen.has(parent.id)) throw new BadRequestException('The navigation tree contains a cycle');
      seen.add(parent.id);
      if (!parent.parentId) break;
      parent = await tx.navigationMenu.findUnique({
        where: { id: parent.parentId },
        select: { id: true, parentId: true },
      });
    }
  }

  private async assertUniqueLabels(
    tx: Prisma.TransactionClient,
    labelEn: string,
    labelBn: string | null,
    excludeId?: string,
  ) {
    const labelEnKey = labelKey(labelEn)!;
    const labelBnKey = labelKey(labelBn);
    const duplicate = await tx.navigationMenu.findFirst({
      where: {
        ...(excludeId ? { id: { not: excludeId } } : {}),
        OR: [{ labelEnKey }, ...(labelBnKey ? [{ labelBnKey }] : [])],
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException(
        'A navigation menu with this English or Bengali label already exists',
      );
    }
  }
}
