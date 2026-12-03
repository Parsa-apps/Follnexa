import type { DatabaseSync } from "node:sqlite";
import type { CampaignInput, CampaignStatus, Role, ServiceCategory } from "@follnexa/core";
import { ApiError } from "../http";
import { applyPoints } from "../points";
import { audit } from "../audit";
import { notify } from "../notify";
import { newId, nowIso, transaction } from "../util";

interface CampaignRow {
  id: string;
  brand_id: string;
  brand_name: string;
  title: string;
  description: string;
  category: ServiceCategory;
  budget_points: number;
  status: CampaignStatus;
  deadline: string | null;
  requirements: string;
  escrow_points: number;
  created_at: string;
  updated_at: string;
  applications_count: number;
  has_applied: number;
}

const CAMPAIGN_SELECT = `
  SELECT c.*, u.name AS brand_name,
    (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id AND ca.status <> 'withdrawn') AS applications_count,
    (SELECT COUNT(*) FROM campaign_applications ca WHERE ca.campaign_id = c.id AND ca.creator_id = ?) AS has_applied
  FROM campaigns c JOIN users u ON u.id = c.brand_id
`;

function mapCampaign(row: CampaignRow) {
  return {
    id: row.id,
    brandId: row.brand_id,
    brandName: row.brand_name,
    title: row.title,
    description: row.description,
    category: row.category,
    budgetPoints: row.budget_points,
    status: row.status,
    deadline: row.deadline,
    requirements: row.requirements,
    escrowPoints: row.escrow_points,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    applicationsCount: row.applications_count,
    hasApplied: Boolean(row.has_applied),
  };
}

export function listCampaigns(
  db: DatabaseSync,
  query: {
    page: number;
    pageSize: number;
    status?: CampaignStatus;
    category?: ServiceCategory;
    q?: string;
    includeAll?: boolean;
  },
  viewerId?: string,
) {
  const where: string[] = [];
  const params: (string | number)[] = [viewerId ?? ""];
  if (query.includeAll) {
    if (query.status) {
      where.push("c.status = ?");
      params.push(query.status);
    }
  } else {
    where.push("c.status IN ('open','in_progress')");
    if (query.status) {
      where.push("c.status = ?");
      params.push(query.status);
    }
  }
  if (query.category) {
    where.push("c.category = ?");
    params.push(query.category);
  }
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
    where.push("(c.title LIKE ? ESCAPE '\\' OR c.description LIKE ? ESCAPE '\\')");
    params.push(pattern, pattern);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = db
    .prepare(`SELECT COUNT(*) AS count FROM campaigns c JOIN users u ON u.id = c.brand_id ${whereSql}`)
    .get(...params.slice(1)) as { count: number };
  const rows = db
    .prepare(`${CAMPAIGN_SELECT} ${whereSql} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, query.pageSize, (query.page - 1) * query.pageSize) as unknown as CampaignRow[];
  return {
    items: rows.map(mapCampaign),
    total: total.count,
    page: query.page,
    pageSize: query.pageSize,
    pages: Math.max(1, Math.ceil(total.count / query.pageSize)),
  };
}

interface CampaignApplicationRow {
  id: string;
  creator_id: string;
  creator_name: string;
  avatar_url: string | null;
  headline: string | null;
  categories: string | null;
  message: string;
  status: string;
  created_at: string;
}

interface CampaignUpdateRow {
  id: string;
  note: string;
  progress: number;
  created_at: string;
  author_name: string;
}

export function getCampaign(db: DatabaseSync, campaignId: string, viewer?: { id: string; role: Role }) {
  const row = db.prepare(`${CAMPAIGN_SELECT} WHERE c.id = ?`).get(viewer?.id ?? "", campaignId) as unknown as
    | CampaignRow
    | undefined;
  if (!row) return null;
  const isOwner = viewer?.id === row.brand_id;
  const isAdmin = viewer?.role === "admin";
  const applications = db
    .prepare(
      `SELECT ca.id, ca.creator_id, ca.message, ca.status, ca.created_at, u.name AS creator_name, u.avatar_url,
              cp.headline, cp.categories
       FROM campaign_applications ca JOIN users u ON u.id = ca.creator_id
       LEFT JOIN creator_profiles cp ON cp.user_id = u.id
       WHERE ca.campaign_id = ? ${isOwner || isAdmin ? "" : "AND ca.creator_id = ?"}
       ORDER BY ca.created_at DESC`,
    )
    .all(...(isOwner || isAdmin ? [campaignId] : [campaignId, viewer?.id ?? ""])) as unknown as CampaignApplicationRow[];
  const updates = db
    .prepare(
      `SELECT cu.id, cu.note, cu.progress, cu.created_at, u.name AS author_name
       FROM campaign_updates cu JOIN users u ON u.id = cu.author_id
       WHERE cu.campaign_id = ? ORDER BY cu.created_at DESC LIMIT 30`,
    )
    .all(campaignId) as unknown as CampaignUpdateRow[];
  return {
    campaign: mapCampaign(row),
    applications: applications.map((application) => ({
      id: application.id,
      creatorId: application.creator_id,
      creatorName: application.creator_name,
      creatorAvatarUrl: application.avatar_url,
      headline: application.headline ?? null,
      categories: application.categories ? JSON.parse(String(application.categories)) : [],
      message: application.message,
      status: application.status,
      createdAt: application.created_at,
    })),
    updates: updates.map((update) => ({
      id: update.id,
      note: update.note,
      progress: update.progress,
      createdAt: update.created_at,
      authorName: update.author_name,
    })),
  };
}

export function createCampaign(db: DatabaseSync, brandId: string, input: CampaignInput) {
  const id = newId();
  const timestamp = nowIso();
  transaction(db, () => {
    db.prepare(
      `INSERT INTO campaigns
        (id, brand_id, title, description, category, budget_points, status, deadline, requirements, escrow_points, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?)`,
    ).run(
      id,
      brandId,
      input.title,
      input.description,
      input.category,
      input.budgetPoints,
      input.deadline ?? null,
      input.requirements,
      input.budgetPoints,
      timestamp,
      timestamp,
    );
    applyPoints(db, {
      userId: brandId,
      amount: -input.budgetPoints,
      type: "campaign_escrow",
      description: `Campaign escrow · ${input.title}`,
      idempotencyKey: `campaign:${id}:escrow`,
      referenceType: "campaign",
      referenceId: id,
      createdBy: brandId,
    });
    notify(db, brandId, {
      type: "campaign",
      title: "Campaign published",
      body: `${input.budgetPoints} points are held in escrow until creators deliver.`,
      href: `/campaigns/${id}`,
    });
    audit(db, {
      actorId: brandId,
      action: "campaign.created",
      entity: "campaign",
      entityId: id,
      metadata: { budget: input.budgetPoints, escrowed: true },
    });
  });
  return getCampaign(db, id, { id: brandId, role: "member" });
}

export function applyToCampaign(db: DatabaseSync, campaignId: string, creatorId: string, message: string) {
  return transaction(db, () => {
    const campaign = db.prepare("SELECT brand_id, title, status, deadline FROM campaigns WHERE id = ?").get(campaignId) as
      | { brand_id: string; title: string; status: CampaignStatus; deadline: string | null }
      | undefined;
    if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
    if (campaign.status !== "open") throw new ApiError(409, "campaign_closed", "This campaign is not accepting applications.");
    if (campaign.deadline && new Date(campaign.deadline).getTime() < Date.now()) {
      throw new ApiError(409, "campaign_expired", "The application deadline has passed.");
    }
    if (campaign.brand_id === creatorId) throw new ApiError(400, "own_campaign", "You cannot apply to your own campaign.");
    const profile = db.prepare("SELECT user_id FROM creator_profiles WHERE user_id = ?").get(creatorId);
    if (!profile) throw new ApiError(403, "creator_required", "Create a creator profile before applying.");
    const existing = db.prepare("SELECT id, status FROM campaign_applications WHERE campaign_id = ? AND creator_id = ?").get(
      campaignId,
      creatorId,
    ) as { id: string; status: string } | undefined;
    if (existing && existing.status !== "withdrawn") {
      throw new ApiError(409, "already_applied", "You already applied to this campaign.");
    }
    const timestamp = nowIso();
    if (existing) {
      db.prepare("UPDATE campaign_applications SET message = ?, status = 'pending', updated_at = ? WHERE id = ?").run(
        message,
        timestamp,
        existing.id,
      );
    } else {
      db.prepare(
        `INSERT INTO campaign_applications (id, campaign_id, creator_id, message, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
      ).run(newId(), campaignId, creatorId, message, timestamp, timestamp);
    }
    notify(db, campaign.brand_id, {
      type: "campaign",
      title: "New campaign application",
      body: `A creator applied to ${campaign.title}.`,
      href: `/campaigns/${campaignId}`,
    });
    audit(db, { actorId: creatorId, action: "campaign.applied", entity: "campaign", entityId: campaignId });
    return { applied: true };
  });
}

export function decideApplication(
  db: DatabaseSync,
  campaignId: string,
  applicationId: string,
  actor: { id: string; role: Role },
  decision: "accepted" | "rejected",
) {
  return transaction(db, () => {
    const campaign = db.prepare("SELECT brand_id, title, status, escrow_points FROM campaigns WHERE id = ?").get(campaignId) as
      | { brand_id: string; title: string; status: CampaignStatus; escrow_points: number }
      | undefined;
    if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
    if (campaign.brand_id !== actor.id && actor.role !== "admin") {
      throw new ApiError(403, "forbidden", "Only the campaign owner can review applications.");
    }
    if (!["open", "in_progress"].includes(campaign.status)) {
      throw new ApiError(409, "campaign_closed", "This campaign is no longer accepting decisions.");
    }
    const application = db
      .prepare("SELECT id, creator_id, status FROM campaign_applications WHERE id = ? AND campaign_id = ?")
      .get(applicationId, campaignId) as { id: string; creator_id: string; status: string } | undefined;
    if (!application) throw new ApiError(404, "application_not_found", "Application not found.");
    if (application.status !== "pending") throw new ApiError(409, "application_decided", "This application was already reviewed.");
    const timestamp = nowIso();
    db.prepare("UPDATE campaign_applications SET status = ?, updated_at = ? WHERE id = ?").run(
      decision,
      timestamp,
      applicationId,
    );
    if (decision === "accepted" && campaign.status === "open") {
      db.prepare("UPDATE campaigns SET status = 'in_progress', updated_at = ? WHERE id = ?").run(timestamp, campaignId);
    }
    notify(db, application.creator_id, {
      type: "campaign",
      title: decision === "accepted" ? "You were selected" : "Application update",
      body:
        decision === "accepted"
          ? `You were accepted to ${campaign.title}. The brand will share next steps.`
          : `Your application to ${campaign.title} was not selected.`,
      href: `/campaigns/${campaignId}`,
    });
    audit(db, {
      actorId: actor.id,
      action: `campaign.application.${decision}`,
      entity: "campaign_application",
      entityId: applicationId,
      metadata: { campaignId },
    });
    return { decided: true };
  });
}

export function withdrawApplication(db: DatabaseSync, campaignId: string, creatorId: string) {
  const row = db
    .prepare("SELECT id, status FROM campaign_applications WHERE campaign_id = ? AND creator_id = ?")
    .get(campaignId, creatorId) as { id: string; status: string } | undefined;
  if (!row || row.status !== "pending") throw new ApiError(409, "cannot_withdraw", "There is no pending application to withdraw.");
  db.prepare("UPDATE campaign_applications SET status = 'withdrawn', updated_at = ? WHERE id = ?").run(nowIso(), row.id);
  audit(db, { actorId: creatorId, action: "campaign.application.withdrawn", entity: "campaign", entityId: campaignId });
  return { withdrawn: true };
}

export function addCampaignUpdate(
  db: DatabaseSync,
  campaignId: string,
  actor: { id: string; role: Role; name: string },
  input: { note: string; progress: number },
) {
  const campaign = db.prepare("SELECT brand_id, title, status FROM campaigns WHERE id = ?").get(campaignId) as
    | { brand_id: string; title: string; status: CampaignStatus }
    | undefined;
  if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
  const accepted = db
    .prepare("SELECT 1 FROM campaign_applications WHERE campaign_id = ? AND creator_id = ? AND status = 'accepted'")
    .get(campaignId, actor.id);
  if (campaign.brand_id !== actor.id && actor.role !== "admin" && !accepted) {
    throw new ApiError(403, "forbidden", "Only the brand or an accepted creator can post updates.");
  }
  if (campaign.status === "cancelled" || campaign.status === "completed") {
    throw new ApiError(409, "campaign_closed", "This campaign is closed.");
  }
  db.prepare(
    "INSERT INTO campaign_updates (id, campaign_id, author_id, note, progress, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(newId(), campaignId, actor.id, input.note, input.progress, nowIso());
  const recipients = db
    .prepare("SELECT creator_id FROM campaign_applications WHERE campaign_id = ? AND status = 'accepted' AND creator_id <> ?")
    .all(campaignId, actor.id) as { creator_id: string }[];
  for (const recipient of recipients) {
    notify(db, recipient.creator_id, {
      type: "campaign",
      title: `${campaign.title} · progress ${input.progress}%`,
      body: input.note.slice(0, 160),
      href: `/campaigns/${campaignId}`,
    });
  }
  if (actor.id !== campaign.brand_id) {
    notify(db, campaign.brand_id, {
      type: "campaign",
      title: `${campaign.title} · creator update`,
      body: input.note.slice(0, 160),
      href: `/campaigns/${campaignId}`,
    });
  }
  audit(db, { actorId: actor.id, action: "campaign.update.posted", entity: "campaign", entityId: campaignId, metadata: { progress: input.progress } });
  return { posted: true };
}

export function completeCampaign(
  db: DatabaseSync,
  campaignId: string,
  actor: { id: string; role: Role },
) {
  return transaction(db, () => {
    const campaign = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(campaignId) as
      | {
          id: string;
          brand_id: string;
          title: string;
          status: CampaignStatus;
          escrow_points: number;
        }
      | undefined;
    if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
    if (campaign.brand_id !== actor.id && actor.role !== "admin") {
      throw new ApiError(403, "forbidden", "Only the campaign owner can complete it.");
    }
    if (!["open", "in_progress"].includes(campaign.status)) {
      throw new ApiError(409, "campaign_closed", "This campaign cannot be completed.");
    }
    const accepted = db
      .prepare("SELECT DISTINCT creator_id FROM campaign_applications WHERE campaign_id = ? AND status = 'accepted'")
      .all(campaignId) as { creator_id: string }[];
    if (accepted.length === 0) throw new ApiError(409, "no_creators", "Accept at least one creator before completing.");
    const escrow = campaign.escrow_points;
    if (escrow <= 0) throw new ApiError(409, "no_escrow", "This campaign has no escrow to release.");
    const share = Math.floor(escrow / accepted.length);
    if (share <= 0) throw new ApiError(409, "budget_too_small", "The budget is too small to split.");
    let paid = 0;
    for (const creator of accepted) {
      applyPoints(db, {
        userId: creator.creator_id,
        amount: share,
        type: "campaign_reward",
        description: `Campaign reward · ${campaign.title}`,
        idempotencyKey: `campaign:${campaign.id}:reward:${creator.creator_id}`,
        referenceType: "campaign",
        referenceId: campaign.id,
        createdBy: actor.id,
      });
      paid += share;
      notify(db, creator.creator_id, {
        type: "campaign",
        title: "Campaign reward released",
        body: `You received ${share} points for ${campaign.title}.`,
        href: "/points",
      });
    }
    const remainder = escrow - paid;
    if (remainder > 0) {
      applyPoints(db, {
        userId: campaign.brand_id,
        amount: remainder,
        type: "refund",
        description: `Unused campaign escrow · ${campaign.title}`,
        idempotencyKey: `campaign:${campaign.id}:remainder`,
        referenceType: "campaign",
        referenceId: campaign.id,
        createdBy: actor.id,
      });
    }
    db.prepare("UPDATE campaigns SET status = 'completed', escrow_points = 0, updated_at = ? WHERE id = ?").run(
      nowIso(),
      campaignId,
    );
    audit(db, {
      actorId: actor.id,
      action: "campaign.completed",
      entity: "campaign",
      entityId: campaignId,
      metadata: { creators: accepted.length, paid, remainder },
    });
    return { completed: true, paid, remainder };
  });
}

export function cancelCampaign(
  db: DatabaseSync,
  campaignId: string,
  actor: { id: string; role: Role },
  reason?: string,
) {
  return transaction(db, () => {
    const campaign = db.prepare("SELECT * FROM campaigns WHERE id = ?").get(campaignId) as
      | { id: string; brand_id: string; title: string; status: CampaignStatus; escrow_points: number }
      | undefined;
    if (!campaign) throw new ApiError(404, "campaign_not_found", "Campaign not found.");
    if (campaign.brand_id !== actor.id && actor.role !== "admin") {
      throw new ApiError(403, "forbidden", "Only the campaign owner can cancel it.");
    }
    if (campaign.status === "completed") throw new ApiError(409, "campaign_completed", "A completed campaign cannot be cancelled.");
    if (campaign.status === "cancelled") throw new ApiError(409, "campaign_cancelled", "This campaign is already cancelled.");
    if (campaign.escrow_points > 0) {
      applyPoints(db, {
        userId: campaign.brand_id,
        amount: campaign.escrow_points,
        type: "refund",
        description: `Campaign escrow refund · ${campaign.title}`,
        idempotencyKey: `campaign:${campaign.id}:cancel-refund`,
        referenceType: "campaign",
        referenceId: campaign.id,
        createdBy: actor.id,
      });
    }
    db.prepare("UPDATE campaigns SET status = 'cancelled', escrow_points = 0, updated_at = ? WHERE id = ?").run(
      nowIso(),
      campaignId,
    );
    db.prepare("UPDATE campaign_applications SET status = 'rejected', updated_at = ? WHERE campaign_id = ? AND status = 'pending'").run(
      nowIso(),
      campaignId,
    );
    const applicants = db
      .prepare("SELECT creator_id FROM campaign_applications WHERE campaign_id = ? AND status = 'accepted'")
      .all(campaignId) as { creator_id: string }[];
    for (const applicant of applicants) {
      notify(db, applicant.creator_id, {
        type: "campaign",
        title: "Campaign cancelled",
        body: `${campaign.title} was cancelled by the brand.`,
        href: `/campaigns/${campaignId}`,
      });
    }
    audit(db, {
      actorId: actor.id,
      action: "campaign.cancelled",
      entity: "campaign",
      entityId: campaignId,
      metadata: { reason: reason ?? null, refunded: campaign.escrow_points },
    });
    return { cancelled: true, refunded: campaign.escrow_points };
  });
}
