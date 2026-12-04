import { describe, expect, it } from "vitest";

import { availableParActions } from "@/lib/par";

const supervisor = { userId: "u-sup", personnelId: "p-sup", level: 1, can: () => true };
const highCommand = { userId: "u-hc", personnelId: "p-hc", level: 2, can: () => true };
const viewer = { userId: "u-view", personnelId: "p-view", level: 0, can: () => false };

const loa = { min_approval_level: 1, independent_review: true };
const promotion = { min_approval_level: 2, independent_review: true };

describe("PAR approval rules", () => {
  it("does not let someone approve a request they filed themselves", () => {
    const par = { status: "submitted", submitted_by: "u-sup", subject_personnel_id: "p-other" };
    const actions = availableParActions(par, loa, supervisor);
    expect(actions).not.toContain("approve");
    expect(actions).not.toContain("reject");
    expect(actions).toContain("withdraw");
  });

  it("does not let the officer a request is about decide it", () => {
    const par = { status: "under_review", submitted_by: "u-else", subject_personnel_id: "p-hc" };
    expect(availableParActions(par, promotion, highCommand)).toEqual([]);
  });

  it("requires a higher level for promotions than for leave", () => {
    const par = { status: "submitted", submitted_by: "u-else", subject_personnel_id: "p-other" };
    expect(availableParActions(par, loa, supervisor)).toContain("approve");
    expect(availableParActions(par, promotion, supervisor)).not.toContain("approve");
    expect(availableParActions(par, promotion, highCommand)).toContain("approve");
  });

  it("only offers completion once a request is approved", () => {
    const base = { submitted_by: "u-else", subject_personnel_id: "p-other" };
    expect(availableParActions({ ...base, status: "submitted" }, loa, supervisor)).not.toContain("complete");
    expect(availableParActions({ ...base, status: "approved" }, loa, supervisor)).toContain("complete");
  });

  it("gives people without review rights no decision steps", () => {
    const par = { status: "submitted", submitted_by: "u-else", subject_personnel_id: "p-view" };
    expect(availableParActions(par, loa, viewer)).toEqual([]);
  });
});
