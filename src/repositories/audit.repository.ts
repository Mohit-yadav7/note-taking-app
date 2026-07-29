import { prisma } from "@/lib/db";

export class AuditRepository {
  static async log(data: {
    action: string;
    ipAddress?: string;
    userAgent?: string;
    userId?: string;
    noteId?: string;
    shareLinkId?: string;
    metadata?: Record<string, any>;
  }) {
    try {
      await prisma.auditLog.create({
        data: {
          action: data.action,
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
          userId: data.userId || null,
          noteId: data.noteId || null,
          shareLinkId: data.shareLinkId || null,
          metadata: data.metadata ? JSON.stringify(data.metadata) : null,
        },
      });
    } catch (err) {
      console.error("Audit log error:", err);
    }
  }
}
