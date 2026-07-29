import { Hono } from "hono";
import { handle } from "hono/vercel";
import { prisma } from "@/lib/db";
import {
  hashPassword,
  comparePassword,
  createSessionToken,
  getCurrentUser,
} from "@/lib/auth";
import { generateToken, generateAccessKey } from "@/lib/utils";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { registerSchema, loginSchema } from "@/validators/auth.validator";
import { createNoteSchema } from "@/validators/note.validator";
import { unlockPasswordSchema } from "@/validators/share.validator";
import { AuditRepository } from "@/repositories/audit.repository";

const app = new Hono().basePath("/api");

// ----------------------------------------------------
// Auth Routes
// ----------------------------------------------------

app.post("/auth/register", async (c) => {
  try {
    const rawBody = await c.req.json();
    const parseResult = registerSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return c.json(
        { error: "Validation failed", details: parseResult.error.flatten().fieldErrors },
        400
      );
    }

    const { name, email, password } = parseResult.data;

    const existingUser = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim(), deletedAt: null },
    });

    if (existingUser) {
      return c.json({ error: "An account with this email already exists" }, 400);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
      },
    });

    const tokenPayload = { userId: user.id, email: user.email, name: user.name };
    const token = await createSessionToken(tokenPayload);

    c.header(
      "Set-Cookie",
      `token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
    );

    return c.json({
      message: "Registration successful",
      user: { id: user.id, name: user.name, email: user.email },
      token,
    });
  } catch (error: any) {
    return c.json({ error: error.message || "Failed to register" }, 500);
  }
});

app.post("/auth/login", async (c) => {
  try {
    const rawBody = await c.req.json();
    const parseResult = loginSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return c.json(
        { error: "Validation failed", details: parseResult.error.flatten().fieldErrors },
        400
      );
    }

    const { email, password } = parseResult.data;

    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim(), deletedAt: null },
    });

    if (!user) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    const isMatch = await comparePassword(password, user.passwordHash);
    if (!isMatch) {
      return c.json({ error: "Invalid email or password" }, 401);
    }

    const tokenPayload = { userId: user.id, email: user.email, name: user.name };
    const token = await createSessionToken(tokenPayload);

    c.header(
      "Set-Cookie",
      `token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
    );

    return c.json({
      message: "Login successful",
      user: { id: user.id, name: user.name, email: user.email },
      token,
    });
  } catch (error: any) {
    return c.json({ error: error.message || "Failed to login" }, 500);
  }
});

app.get("/auth/me", async (c) => {
  const user = await getCurrentUser(c.req.raw.headers);
  if (!user) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  return c.json({ user });
});

app.post("/auth/logout", async (c) => {
  c.header(
    "Set-Cookie",
    `token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
  return c.json({ message: "Logged out" });
});

// ----------------------------------------------------
// Note Management Routes (Authenticated)
// ----------------------------------------------------

app.post("/notes", async (c) => {
  const currentUser = await getCurrentUser(c.req.raw.headers);
  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  try {
    const rawBody = await c.req.json();
    const parseResult = createNoteSchema.safeParse(rawBody);

    if (!parseResult.success) {
      return c.json(
        { error: "Validation failed", details: parseResult.error.flatten().fieldErrors },
        400
      );
    }

    const { title, content, shareType, accessType, expiryDateTime, password } = parseResult.data;

    let displayPassword: string | null = null;
    let passwordHash: string | null = null;

    if (accessType === "PASSWORD") {
      const plainPassword = password && password.trim() ? password.trim() : generateAccessKey();
      displayPassword = plainPassword;
      passwordHash = await hashPassword(plainPassword);
    }

    let expiresAt: Date | null = null;
    if (shareType === "TIME_BASED" && expiryDateTime) {
      expiresAt = new Date(expiryDateTime);
      if (isNaN(expiresAt.getTime())) {
        return c.json({ error: "Invalid expiry date/time" }, 400);
      }
    }

    const token = generateToken(16);

    const result = await prisma.$transaction(async (tx) => {
      const note = await tx.note.create({
        data: {
          title: title.trim(),
          content: content.trim(),
          userId: currentUser.userId,
        },
      });

      const shareLink = await tx.shareLink.create({
        data: {
          noteId: note.id,
          token,
          shareType,
          accessType,
          passwordHash,
          displayPassword,
          expiresAt,
        },
      });

      return { note, shareLink };
    });

    // Audit log
    await AuditRepository.log({
      action: "NOTE_CREATED",
      userId: currentUser.userId,
      noteId: result.note.id,
      shareLinkId: result.shareLink.id,
      metadata: { shareType, accessType },
    });

    return c.json({
      message: "Note created successfully",
      note: result.note,
      shareLink: {
        ...result.shareLink,
        passwordHash: undefined,
      },
    });
  } catch (error: any) {
    return c.json({ error: error.message || "Failed to create note" }, 500);
  }
});

app.get("/notes", async (c) => {
  const currentUser = await getCurrentUser(c.req.raw.headers);
  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const querySearch = c.req.query("search") || "";

  const notes = await prisma.note.findMany({
    where: {
      userId: currentUser.userId,
      deletedAt: null,
      title: querySearch ? { contains: querySearch } : undefined,
    },
    orderBy: { createdAt: "desc" },
    include: {
      shareLinks: {
        where: { deletedAt: null },
        select: {
          id: true,
          token: true,
          shareType: true,
          accessType: true,
          displayPassword: true,
          expiresAt: true,
          isRevoked: true,
          isUsed: true,
          viewCount: true,
          failedAttempts: true,
          createdAt: true,
        },
      },
    },
  });

  return c.json({ notes });
});

app.get("/notes/:id", async (c) => {
  const currentUser = await getCurrentUser(c.req.raw.headers);
  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");
  const note = await prisma.note.findFirst({
    where: { id, userId: currentUser.userId, deletedAt: null },
    include: {
      shareLinks: {
        where: { deletedAt: null },
        select: {
          id: true,
          token: true,
          shareType: true,
          accessType: true,
          displayPassword: true,
          expiresAt: true,
          isRevoked: true,
          isUsed: true,
          usedAt: true,
          viewCount: true,
          failedAttempts: true,
          createdAt: true,
        },
      },
    },
  });

  if (!note) {
    return c.json({ error: "Note not found" }, 404);
  }

  return c.json({ note });
});

app.post("/notes/:id/revoke", async (c) => {
  const currentUser = await getCurrentUser(c.req.raw.headers);
  if (!currentUser) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const id = c.req.param("id");

  const note = await prisma.note.findFirst({
    where: { id, userId: currentUser.userId, deletedAt: null },
    include: { shareLinks: true },
  });

  if (!note || note.shareLinks.length === 0) {
    return c.json({ error: "Note or share link not found" }, 404);
  }

  const updatedLink = await prisma.shareLink.update({
    where: { id: note.shareLinks[0].id },
    data: { isRevoked: true },
  });

  await AuditRepository.log({
    action: "LINK_REVOKED",
    userId: currentUser.userId,
    noteId: note.id,
    shareLinkId: updatedLink.id,
  });

  return c.json({
    message: "Share link force-invalidated successfully",
    shareLink: {
      ...updatedLink,
      passwordHash: undefined,
    },
  });
});

// ----------------------------------------------------
// Public Share Access Routes
// ----------------------------------------------------

app.get("/share/:token", async (c) => {
  const token = c.req.param("token");

  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: {
      note: {
        select: { title: true, content: true },
      },
    },
  });

  if (!shareLink || shareLink.deletedAt) {
    return c.json({ error: "Share link not found", status: "NOT_FOUND" }, 404);
  }

  if (shareLink.isRevoked) {
    return c.json(
      { error: "This share link has been force-invalidated by the owner.", status: "REVOKED" },
      410
    );
  }

  if (shareLink.shareType === "ONE_TIME" && shareLink.isUsed) {
    return c.json(
      { error: "This one-time share link has already been viewed and expired.", status: "USED" },
      410
    );
  }

  if (
    shareLink.shareType === "TIME_BASED" &&
    shareLink.expiresAt &&
    new Date() > new Date(shareLink.expiresAt)
  ) {
    return c.json(
      {
        error: `This share link expired on ${new Date(shareLink.expiresAt).toLocaleString()}`,
        status: "EXPIRED",
        expiresAt: shareLink.expiresAt,
      },
      410
    );
  }

  if (shareLink.accessType === "PASSWORD") {
    return c.json({
      status: "PASSWORD_REQUIRED",
      accessType: "PASSWORD",
      shareType: shareLink.shareType,
      expiresAt: shareLink.expiresAt,
      noteTitle: shareLink.note.title,
    });
  }

  // Public Link -> Atomic Update & Race Condition Protection
  if (shareLink.shareType === "ONE_TIME") {
    const atomicResult = await prisma.$transaction(async (tx) => {
      const current = await tx.shareLink.findUnique({ where: { id: shareLink.id } });
      if (!current || current.isUsed || current.isRevoked) {
        return null;
      }

      return await tx.shareLink.update({
        where: { id: shareLink.id },
        data: {
          isUsed: true,
          usedAt: new Date(),
          viewCount: { increment: 1 },
        },
      });
    });

    if (!atomicResult) {
      return c.json(
        { error: "This one-time share link has already been viewed and expired.", status: "USED" },
        410
      );
    }

    await AuditRepository.log({
      action: "LINK_VIEWED",
      shareLinkId: shareLink.id,
      noteId: shareLink.noteId,
      metadata: { shareType: "ONE_TIME", accessType: "PUBLIC" },
    });

    return c.json({
      status: "SUCCESS",
      note: shareLink.note,
      shareType: shareLink.shareType,
      viewCount: atomicResult.viewCount,
    });
  } else {
    const updated = await prisma.shareLink.update({
      where: { id: shareLink.id },
      data: { viewCount: { increment: 1 } },
    });

    await AuditRepository.log({
      action: "LINK_VIEWED",
      shareLinkId: shareLink.id,
      noteId: shareLink.noteId,
      metadata: { shareType: "TIME_BASED", accessType: "PUBLIC" },
    });

    return c.json({
      status: "SUCCESS",
      note: shareLink.note,
      shareType: shareLink.shareType,
      viewCount: updated.viewCount,
    });
  }
});

app.post("/share/:token/unlock", async (c) => {
  const token = c.req.param("token");
  const rawBody = await c.req.json();
  const parseResult = unlockPasswordSchema.safeParse(rawBody);

  if (!parseResult.success) {
    return c.json({ error: "Password is required" }, 400);
  }

  const { password } = parseResult.data;
  const clientIp = c.req.header("x-forwarded-for") || "local_client";
  const rateLimitKey = `unlock_${token}_${clientIp}`;

  const rateLimit = checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000);
  if (!rateLimit.success) {
    const minutesLeft = Math.ceil((rateLimit.resetAt - Date.now()) / 60000);
    return c.json(
      {
        error: `Too many failed password attempts. Please try again in ${minutesLeft} minute(s).`,
        status: "RATE_LIMITED",
      },
      429
    );
  }

  const shareLink = await prisma.shareLink.findUnique({
    where: { token },
    include: { note: { select: { title: true, content: true } } },
  });

  if (!shareLink || shareLink.deletedAt) {
    return c.json({ error: "Share link not found", status: "NOT_FOUND" }, 404);
  }

  if (shareLink.isRevoked) {
    return c.json(
      { error: "This share link has been force-invalidated by the owner.", status: "REVOKED" },
      410
    );
  }

  if (shareLink.shareType === "ONE_TIME" && shareLink.isUsed) {
    return c.json(
      { error: "This one-time share link has already been viewed and expired.", status: "USED" },
      410
    );
  }

  if (
    shareLink.shareType === "TIME_BASED" &&
    shareLink.expiresAt &&
    new Date() > new Date(shareLink.expiresAt)
  ) {
    return c.json(
      { error: "This share link has expired.", status: "EXPIRED" },
      410
    );
  }

  if (shareLink.accessType !== "PASSWORD" || !shareLink.passwordHash) {
    return c.json({ error: "This link does not require password unlock." }, 400);
  }

  const isCorrect = await comparePassword(password, shareLink.passwordHash);

  if (!isCorrect) {
    await prisma.shareLink.update({
      where: { id: shareLink.id },
      data: { failedAttempts: { increment: 1 } },
    });

    await AuditRepository.log({
      action: "PASSWORD_FAILED",
      shareLinkId: shareLink.id,
      noteId: shareLink.noteId,
      ipAddress: clientIp,
    });

    return c.json(
      {
        error: "Incorrect access password.",
        status: "INVALID_PASSWORD",
        remainingAttempts: rateLimit.remaining,
      },
      401
    );
  }

  resetRateLimit(rateLimitKey);

  if (shareLink.shareType === "ONE_TIME") {
    const atomicResult = await prisma.$transaction(async (tx) => {
      const current = await tx.shareLink.findUnique({ where: { id: shareLink.id } });
      if (!current || current.isUsed || current.isRevoked) {
        return null;
      }

      return await tx.shareLink.update({
        where: { id: shareLink.id },
        data: {
          isUsed: true,
          usedAt: new Date(),
          viewCount: { increment: 1 },
        },
      });
    });

    if (!atomicResult) {
      return c.json(
        { error: "This one-time share link has already been viewed and expired.", status: "USED" },
        410
      );
    }

    await AuditRepository.log({
      action: "LINK_VIEWED",
      shareLinkId: shareLink.id,
      noteId: shareLink.noteId,
      ipAddress: clientIp,
      metadata: { shareType: "ONE_TIME", accessType: "PASSWORD" },
    });

    return c.json({
      status: "SUCCESS",
      note: shareLink.note,
      shareType: shareLink.shareType,
      viewCount: atomicResult.viewCount,
    });
  } else {
    const updated = await prisma.shareLink.update({
      where: { id: shareLink.id },
      data: { viewCount: { increment: 1 } },
    });

    await AuditRepository.log({
      action: "LINK_VIEWED",
      shareLinkId: shareLink.id,
      noteId: shareLink.noteId,
      ipAddress: clientIp,
      metadata: { shareType: "TIME_BASED", accessType: "PASSWORD" },
    });

    return c.json({
      status: "SUCCESS",
      note: shareLink.note,
      shareType: shareLink.shareType,
      viewCount: updated.viewCount,
    });
  }
});

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);
