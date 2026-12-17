import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../../database/audit.service";
import { PrismaService } from "../../database/prisma.service";
import { buildNavigationTree } from "./navigation.service";
import { NavigationService } from "./navigation.service";
import { validatePageLayout } from "./page-layout";
import { buildPartnerApplicationLayout } from "./partner-application-layout";

describe("validatePageLayout", () => {
  it("creates a bilingual partner application with all requested support types", () => {
    const layout = buildPartnerApplicationLayout();
    validatePageLayout(layout);
    const form = layout.rows[0].columns[0].blocks[0];
    expect(form.type).toBe("form");
    if (form.type !== "form") return;
    const partnerType = form.fields.find(
      (field) => field.key === "partner_type",
    );
    expect(partnerType?.options).toHaveLength(13);
    expect(partnerType?.options?.[0]).toMatchObject({
      value: "financial",
      labelEn: "Financial Support",
      labelBn: "আর্থিক সহযোগিতা",
    });

  });

  it("accepts responsive rows whose column widths fill the 12-column grid", () => {
    expect(() =>
      validatePageLayout({
        version: 1,
        rows: [
          {
            id: "row-1",
            columns: [
              {
                id: "column-1",
                span: 6,
                blocks: [
                  {
                    id: "text-1",
                    type: "text",
                    bodyEn: "Hello",
                    bodyBn: "হ্যালো",
                  },
                ],
              },
              { id: "column-2", span: 6, blocks: [] },
            ],
          },
        ],
      }),
    ).not.toThrow();
  });

  it("rejects invalid grid widths and executable URL schemes", () => {
    expect(() =>
      validatePageLayout({
        version: 1,
        rows: [
          {
            id: "row-1",
            columns: [
              {
                id: "column-1",
                span: 12,
                blocks: [
                  {
                    id: "button-1",
                    type: "button",
                    labelEn: "Open",
                    labelBn: "",
                    href: "javascript:alert(1)",
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).toThrow("safe URL");
    expect(() =>
      validatePageLayout({
        version: 1,
        rows: [
          { id: "row-1", columns: [{ id: "column-1", span: 6, blocks: [] }] },
        ],
      }),
    ).toThrow("add up to 12");
  });

  it("accepts a safe submission form and rejects duplicate field keys", () => {
    const form = {
      id: "contact-form",
      type: "form",
      headingEn: "Contact us",
      headingBn: "যোগাযোগ করুন",
      bodyEn: "",
      bodyBn: "",
      submitLabelEn: "Submit",
      submitLabelBn: "জমা দিন",
      actionId: "submission.store",
      fields: [
        {
          key: "email",
          labelEn: "Email",
          labelBn: "ইমেইল",
          type: "email",
          required: true,
          maxLength: 200,
        },
        {
          key: "topic",
          labelEn: "Topic",
          labelBn: "বিষয়",
          type: "select",
          required: true,
          maxLength: 100,
          options: ["General", "Support"],
        },
      ],
    };
    const layout = {
      version: 1,
      rows: [
        {
          id: "row-1",
          columns: [{ id: "column-1", span: 12, blocks: [form] }],
        },
      ],
    };

    expect(() => validatePageLayout(layout)).not.toThrow();
    expect(() =>
      validatePageLayout({
        ...layout,
        rows: [
          {
            id: "row-1",
            columns: [
              {
                id: "column-1",
                span: 12,
                blocks: [
                  { ...form, fields: [form.fields[0], { ...form.fields[0] }] },
                ],
              },
            ],
          },
        ],
      }),
    ).toThrow("must be unique");
    expect(() =>
      validatePageLayout({
        ...layout,
        rows: [
          {
            id: "row-1",
            columns: [
              {
                id: "column-1",
                span: 12,
                blocks: [
                  {
                    ...form,
                    fields: [
                      { ...form.fields[1], options: ["General", "General"] },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).toThrow("unique values");
    expect(() =>
      validatePageLayout({
        ...layout,
        rows: [
          {
            id: "row-1",
            columns: [
              {
                id: "column-1",
                span: 12,
                blocks: [
                  {
                    ...form,
                    fields: [
                      {
                        ...form.fields[1],
                        options: [
                          { value: "one", labelEn: "One", labelBn: "" },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).toThrow("both language labels");
  });

  it("accepts editable legacy page blocks and validates optional hero settings", () => {
    expect(() =>
      validatePageLayout({
        version: 1,
        hero: {
          variant: "light",
          subtitleEn: "Tagline",
          subtitleBn: "পরিচিতি",
        },
        rows: [
          {
            id: "about-row",
            gap: "wide",
            columns: [
              {
                id: "about-copy",
                span: 12,
                blocks: [
                  {
                    id: "label",
                    type: "eyebrow",
                    textEn: "About",
                    textBn: "পরিচিতি",
                  },
                  {
                    id: "feature",
                    type: "feature-card",
                    icon: "graduation",
                    titleEn: "Education",
                    titleBn: "শিক্ষা",
                    bodyEn: "Youth skills",
                    bodyBn: "যুব দক্ষতা",
                  },
                  {
                    id: "facts",
                    type: "site-facts",
                    facts: [
                      {
                        key: "founded",
                        labelEn: "Founded",
                        labelBn: "প্রতিষ্ঠিত",
                      },
                      {
                        key: "registration",
                        labelEn: "Registration",
                        labelBn: "নিবন্ধন",
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).not.toThrow();
    expect(() =>
      validatePageLayout({
        version: 1,
        hero: { variant: "custom-html", subtitleEn: "", subtitleBn: "" },
        rows: [],
      }),
    ).toThrow("hero.variant");
  });
});

describe("buildNavigationTree", () => {
  const createdAt = new Date("2026-01-01T00:00:00.000Z");
  const item = (id: string, parentId: string | null, order: number) => ({
    id,
    parentId,
    order,
    createdAt,
    page: { slug: id },
  });

  it("connects nested menu items even when children are returned before parents", () => {
    const tree = buildNavigationTree([
      item("grandchild", "child", 0),
      item("second-root", null, 1),
      item("child", "root", 0),
      item("root", null, 0),
    ]);

    expect(tree.map((node) => node.id)).toEqual(["second-root", "root"]);
    expect(tree[1].children[0].children[0].id).toBe("grandchild");
  });

  it("does not expose descendants whose parent was filtered out", () => {
    const tree = buildNavigationTree([item("child", "hidden-parent", 0)]);
    expect(tree).toEqual([]);
  });
});

describe("NavigationService", () => {
  const publishedFormLayout = {
    version: 1,
    rows: [
      {
        id: "row-1",
        columns: [
          {
            id: "column-1",
            span: 12,
            blocks: [
              {
                id: "contact-form",
                type: "form",
                headingEn: "Contact us",
                headingBn: "যোগাযোগ করুন",
                bodyEn: "",
                bodyBn: "",
                submitLabelEn: "Submit",
                submitLabelBn: "জমা দিন",
                actionId: "submission.store",
                fields: [
                  {
                    key: "email",
                    labelEn: "Email",
                    labelBn: "ইমেইল",
                    type: "email",
                    required: true,
                    maxLength: 200,
                  },
                  {
                    key: "topic",
                    labelEn: "Topic",
                    labelBn: "বিষয়",
                    type: "select",
                    required: true,
                    maxLength: 100,
                    options: ["General", "Support"],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  it("validates form answers against published fields before storing a submission", async () => {
    const create = jest.fn().mockResolvedValue({ id: "submission-1" });
    const prisma = {
      navigationPage: {
        findUnique: jest.fn().mockResolvedValue({
          id: "page-1",
          slug: "contact",
          publishedLayout: publishedFormLayout,
          navigationMenu: {
            enabled: true,
            parentId: null,
            _count: { children: 0 },
          },
        }),
      },
      navigationFormSubmission: { create },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(
      service.submitPageForm("contact", "contact-form", {
        email: "person@example.org",
        topic: "Other",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(create).not.toHaveBeenCalled();

    await service.submitPageForm("contact", "contact-form", {
      email: "person@example.org",
      topic: "General",
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        navigationPageId: "page-1",
        blockId: "contact-form",
        answers: { email: "person@example.org", topic: "General" },
      },
    });
  });

  it("stores the stable value for a bilingual select option", async () => {
    const create = jest.fn().mockResolvedValue({ id: "submission-2" });
    const layout = {
      version: 1,
      rows: [
        {
          id: "row-1",
          columns: [
            {
              id: "column-1",
              span: 12,
              blocks: [
                {
                  id: "partner-form",
                  type: "form",
                  headingEn: "Partner",
                  headingBn: "পার্টনার",
                  bodyEn: "",
                  bodyBn: "",
                  submitLabelEn: "Submit",
                  submitLabelBn: "জমা দিন",
                  actionId: "submission.store",
                  fields: [
                    {
                      key: "partner_type",
                      labelEn: "Partner type",
                      labelBn: "পার্টনারের ধরন",
                      type: "select",
                      required: true,
                      maxLength: 80,
                      options: [
                        {
                          value: "medical",
                          labelEn: "Medical Support",
                          labelBn: "চিকিৎসা সহযোগিতা",
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    const prisma = {
      navigationPage: {
        findUnique: jest.fn().mockResolvedValue({
          id: "page-1",
          slug: "become-a-partner",
          publishedLayout: layout,
          navigationMenu: {
            enabled: true,
            parentId: null,
            _count: { children: 0 },
          },
        }),
      },
      navigationFormSubmission: { create },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await service.submitPageForm("become-a-partner", "partner-form", {
      partner_type: "medical",
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        navigationPageId: "page-1",
        blockId: "partner-form",
        answers: { partner_type: "medical" },
      },
    });
  });

  it("hides pages for parent menus while keeping leaf pages public", async () => {
    const prisma = {
      navigationMenu: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "parent",
            parentId: null,
            order: 0,
            createdAt: new Date(),
            href: "/organization",
            page: { slug: "organization" },
            _count: { children: 1 },
          },
          {
            id: "child",
            parentId: "parent",
            order: 0,
            createdAt: new Date(),
            href: null,
            page: { slug: "about-us" },
            _count: { children: 0 },
          },
        ]),
      },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    const tree = await service.publicTree();

    expect(tree[0]).toMatchObject({
      isGroup: true,
      href: null,
      page: null,
      children: [{ isGroup: false, href: null, page: { slug: "about-us" } }],
    });
  });

  it("omits groups with no publicly enabled submenu items", async () => {
    const prisma = {
      navigationMenu: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "hidden-group",
            parentId: null,
            order: 0,
            createdAt: new Date(),
            href: null,
            page: { slug: "hidden-group" },
            _count: { children: 1 },
          },
        ]),
      },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(service.publicTree()).resolves.toEqual([]);
  });

  it("does not publish a page belonging to a parent menu", async () => {
    const prisma = {
      navigationPage: {
        findUnique: jest.fn().mockResolvedValue({
          navigationMenu: {
            enabled: true,
            parentId: null,
            _count: { children: 1 },
          },
        }),
      },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(service.publicPage("organization")).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it("does not select draft layouts in public page responses", async () => {
    const findUnique = jest.fn().mockResolvedValue(null);
    const prisma = {
      navigationPage: { findUnique },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(service.publicPage("draft-page")).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(findUnique).toHaveBeenCalledWith({
      where: { slug: "draft-page" },
      select: expect.objectContaining({
        publishedLayout: true,
        navigationMenu: expect.any(Object),
      }),
    });
    expect(findUnique.mock.calls[0][0].select).not.toHaveProperty(
      "draftLayout",
    );
  });

  it("preserves stored page data when updating a parent menu", async () => {
    const update = jest
      .fn()
      .mockResolvedValue({ id: "parent", labelEn: "Organization" });
    const tx = {
      navigationMenu: {
        findUnique: jest.fn().mockResolvedValue({
          id: "parent",
          parentId: null,
          labelEn: "Organization",
          labelBn: null,
          descriptionEn: null,
          descriptionBn: null,
          href: null,
          order: 0,
          enabled: true,
          page: {
            slug: "organization",
            titleEn: "Organization",
            titleBn: null,
            bodyEn: "Existing content",
            bodyBn: "",
          },
          _count: { children: 1 },
        }),
        findFirst: jest.fn().mockResolvedValue(null),
        update,
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await service.update("parent", { labelEn: "Organization" });

    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ page: undefined }),
      }),
    );
  });

  it("saves validated layouts as drafts without publishing them", async () => {
    const layout = {
      version: 1,
      rows: [
        { id: "row-1", columns: [{ id: "column-1", span: 12, blocks: [] }] },
      ],
    };
    const update = jest
      .fn()
      .mockResolvedValue({ id: "page-1", draftLayout: layout });
    const prisma = {
      navigationPage: {
        findUnique: jest.fn().mockResolvedValue({
          id: "page-1",
          slug: "new-page",
          titleEn: "New Page",
          navigationMenu: { _count: { children: 0 } },
        }),
        update,
      },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await service.savePageLayout("menu-1", layout);

    expect(update).toHaveBeenCalledWith({
      where: { id: "page-1" },
      data: { draftLayout: layout },
    });
  });

  it("publishes the saved layout only after a draft exists", async () => {
    const layout = {
      version: 1,
      rows: [
        { id: "row-1", columns: [{ id: "column-1", span: 12, blocks: [] }] },
      ],
    };
    const update = jest
      .fn()
      .mockResolvedValue({ id: "page-1", publishedLayout: layout });
    const prisma = {
      navigationPage: {
        findUnique: jest.fn().mockResolvedValue({
          id: "page-1",
          slug: "new-page",
          titleEn: "New Page",
          draftLayout: layout,
          navigationMenu: { _count: { children: 0 } },
        }),
        update,
      },
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await service.publishPageLayout("menu-1");

    expect(update).toHaveBeenCalledWith({
      where: { id: "page-1" },
      data: { publishedLayout: layout, publishedAt: expect.any(Date) },
    });
  });

  it("rejects duplicate labels across parent and child menus", async () => {
    const menuCreate = jest.fn();
    const tx = {
      navigationMenu: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: "about-us", parentId: null }),
        findFirst: jest.fn().mockResolvedValue({ id: "existing-about-us" }),
        create: menuCreate,
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(
      service.create({ labelEn: "About Us", parentId: "about-us" }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(menuCreate).not.toHaveBeenCalled();
  });

  it("adds a suffix when another page already occupies the generated slug", async () => {
    const menuCreate = jest.fn().mockResolvedValue({
      id: "menu-new",
      labelEn: "Our Story",
      parentId: "about-us",
      page: { slug: "our-story-2" },
    });
    const tx = {
      navigationMenu: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: "about-us", parentId: null }),
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ order: 0 }),
        create: menuCreate,
      },
      navigationPage: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({ id: "page-about-us" })
          .mockResolvedValueOnce(null),
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await service.create({ labelEn: "Our Story", parentId: "about-us" });

    expect(menuCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          parentId: "about-us",
          page: { create: expect.objectContaining({ slug: "our-story-2" }) },
        }),
      }),
    );
  });

  it("creates a page in the same operation as a nested menu", async () => {
    const menuCreate = jest.fn().mockResolvedValue({
      id: "menu-new",
      labelEn: "New Section",
      parentId: "menu-parent",
      page: { slug: "new-section", bodyEn: "Page content" },
    });
    const tx = {
      navigationMenu: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: "menu-parent", parentId: null }),
        findFirst: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({ order: 2 }),
        create: menuCreate,
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const audit = { log: jest.fn() } as unknown as AuditService;
    const service = new NavigationService(prisma, audit);

    await service.create(
      {
        labelEn: "New Section",
        slug: "new-section",
        parentId: "menu-parent",
        bodyEn: "Page content",
      },
      { sub: "admin-1", email: "admin@example.invalid", role: "ADMIN" },
    );

    expect(menuCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          parentId: "menu-parent",
          order: 3,
          page: {
            create: expect.objectContaining({
              slug: "new-section",
              titleEn: "New Section",
              bodyEn: "Page content",
            }),
          },
        }),
        include: { page: true },
      }),
    );
    expect(audit.log).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ action: "NAVIGATION_CREATE" }),
    );
  });

  it("rejects moving a menu under one of its descendants", async () => {
    const update = jest.fn();
    const tx = {
      navigationMenu: {
        findUnique: jest
          .fn()
          .mockResolvedValueOnce({
            id: "current",
            parentId: null,
            labelEn: "Current",
            page: {
              slug: "current",
              titleEn: "Current",
              titleBn: null,
              bodyEn: "",
              bodyBn: "",
            },
          })
          .mockResolvedValueOnce({ id: "child", parentId: "current" })
          .mockResolvedValueOnce({ id: "current", parentId: null }),
        update,
      },
    };
    const prisma = {
      $transaction: jest.fn((callback: (transaction: typeof tx) => unknown) =>
        callback(tx),
      ),
    } as unknown as PrismaService;
    const service = new NavigationService(prisma, {
      log: jest.fn(),
    } as unknown as AuditService);

    await expect(
      service.update("current", { labelEn: "Current", parentId: "child" }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(update).not.toHaveBeenCalled();
  });
});

describe("adminFormSubmissions", () => {
  it("can restrict the submissions list to a specific navigation page", async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const service = new NavigationService(
      {
        navigationFormSubmission: { findMany },
      } as unknown as PrismaService,
      { log: jest.fn() } as unknown as AuditService,
    );

    await service.adminFormSubmissions("become-a-partner");

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { navigationPage: { is: { slug: "become-a-partner" } } },
      }),
    );
  });
});
