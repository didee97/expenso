import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { visibleCategories } from "@/lib/dashboard";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Prisma } from "@prisma/client";

export const metadata = { title: "Activity" };

function describe(
  event: { type: string; actor: { displayName: string }; payload: Prisma.JsonValue },
  isMe: boolean,
): string {
  const who = isMe ? "You" : event.actor.displayName;
  const payload = (event.payload ?? {}) as Record<string, unknown>;

  switch (event.type) {
    case "expense.created": {
      const amount = typeof payload.amountMinor === "number" && typeof payload.currency === "string"
        ? ` ${formatMoney(payload.amountMinor, payload.currency)}`
        : "";
      return `${who} added an expense${amount}`;
    }
    case "expense.updated":
      return `${who} updated an expense`;
    case "expense.deleted":
      return `${who} deleted an expense`;
    case "category.created":
      return `${who} created a category`;
    case "category.archived":
      return `${who} archived a category`;
    case "category.restored":
      return `${who} restored a category`;
    case "grant.created":
      return `${who} shared a category with @${String(payload.grantee ?? "someone")}`;
    case "grant.revoked":
      return `${who} revoked access to a category`;
    case "password.changed":
      return `${who} changed the password`;
    case "recovery.generated":
      return `${who} generated new recovery codes`;
    case "user.created":
      return `${who} created the account`;
    default:
      return event.type.replace(".", " ");
  }
}

export default async function ActivityPage() {
  const user = await requireUser();
  const categories = await visibleCategories(user.id);
  const ids = categories.map((c) => c.id);

  const events = await prisma.activityEvent.findMany({
    where: {
      OR: [{ actorId: user.id }, ...(ids.length ? [{ categoryId: { in: ids } }] : [])],
    },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: { actor: { select: { displayName: true } } },
  });

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">Audit trail</div>
          <h1 className="page-title">Activity</h1>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="empty">
          <div className="display">Nothing yet</div>
          Changes to shared categories and your own actions will appear here.
        </div>
      ) : (
        <ul className="tx-list">
          {events.map((e) => (
            <li className="tx" key={e.id}>
              <span className="dot" style={{ "--c": "var(--ink-3)", marginTop: 0, width: 5, height: 5 } as React.CSSProperties} />
              <div className="body">
                <div className="t" style={{ whiteSpace: "normal" }}>{describe(e, e.actorId === user.id)}</div>
                <div className="m">{formatDay(e.createdAt, user.timezone)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
