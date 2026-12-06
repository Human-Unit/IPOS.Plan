import { describe, expect, it } from "vitest";
import { applyProposal, runCommand } from "@/features/manager-agent/commands";
import type { Plan } from "@/lib/schema/plan";
import type { Person } from "@/lib/schema/person";

const now = "2026-12-06T10:00:00.000Z";
const plan: Plan = {
  schemaVersion: 1, id: "p", version: 4, title: "Редакция", createdAt: now, updatedAt: now,
  blocks: [{ type: "task", props: { taskId: "film" } }],
  tasks: { film: { id: "film", title: "Интервью", status: "todo", deadline: "2026-12-04", priority: "high" } },
};
const person: Person = {
  id: "3dced700-583f-4c7a-86df-25c40454f516", displayName: "Амина", aliases: ["Ами"],
  role: "", notes: "", specializations: [], membershipStatus: "active",
  version: 1, createdAt: now, updatedAt: now,
};
const today = "2026-12-06";

describe("IPOS manager commands", () => {
  it("lists real overdue tasks without writing", () => {
    expect(runCommand(plan, "Что просрочено?", today).tasks).toEqual([plan.tasks.film]);
    expect(runCommand(plan, "Сводка", today).proposal).toBeUndefined();
  });
  it("proposes a valid deadline and refuses a stale revision", () => {
    const reply = runCommand(plan, "Дедлайн «Интервью» 2026-12-12", today);
    expect(reply.proposal?.before).toBe("2026-12-04");
    expect(applyProposal(plan, reply.proposal!, () => "new").tasks.film.deadline).toBe("2026-12-12");
    expect(() => applyProposal({ ...plan, version: 5 }, reply.proposal!, () => "new")).toThrow("План изменился");
    expect(runCommand(plan, "Дедлайн «Интервью» 2026-02-31", today).proposal).toBeUndefined();
  });
  it("never makes publication or multi-target proposals", () => {
    expect(runCommand(plan, "Перемести «Интервью» в Опубликовано", today).proposal).toBeUndefined();
    const duplicate: Plan = {
      ...plan,
      blocks: [...plan.blocks, { type: "task", props: { taskId: "film2" } }],
      tasks: { ...plan.tasks, film2: { ...plan.tasks.film, id: "film2" } },
    };
    expect(runCommand(duplicate, "Перемести «Интервью» в Монтаж", today).tasks).toHaveLength(2);
  });
  it("adds an active roster member without discarding existing assignment text", () => {
    const existing = { ...plan, tasks: { film: { ...plan.tasks.film, assignee: "Диёр" } } };
    const reply = runCommand(existing, "Назначь «Интервью» «Ами»", today, [person]);
    expect(reply.proposal?.after).toBe("Диёр, Амина");
    expect(applyProposal(existing, reply.proposal!, () => "new", person).tasks.film.assignee).toBe("Диёр, Амина");
    expect(() => applyProposal(existing, reply.proposal!, () => "new", { ...person, version: 2 })).toThrow("Данные активиста изменились");
    expect(runCommand(existing, "Назначь «Интервью» «Ами»", today, [{ ...person, membershipStatus: "inactive" }]).proposal).toBeUndefined();
  });
});
