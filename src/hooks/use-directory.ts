import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import {
  parTypesQuery,
  personnelQuery,
  positionsQuery,
  profilesQuery,
  ranksQuery,
  subdivisionsQuery,
  type Personnel,
} from "@/lib/data";

/** Shared lookups (people, ranks, slots, subdivisions, accounts) loaded once by the signed-in layout. */
export function useDirectory() {
  const { data: personnel } = useSuspenseQuery(personnelQuery);
  const { data: ranks } = useSuspenseQuery(ranksQuery);
  const { data: positions } = useSuspenseQuery(positionsQuery);
  const { data: subs } = useSuspenseQuery(subdivisionsQuery);
  const { data: profiles } = useSuspenseQuery(profilesQuery);
  const { data: parTypes } = useSuspenseQuery(parTypesQuery);

  return useMemo(() => {
    const personById = new Map(personnel.map((p) => [p.id, p]));
    const rankById = new Map(ranks.map((r) => [r.id, r]));
    const profileById = new Map(profiles.map((p) => [p.id, p]));
    const subById = new Map(subs.subdivisions.map((s) => [s.id, s]));
    const typeByKey = new Map(parTypes.map((t) => [t.key, t]));
    const rankOrder = (p: Personnel) => rankById.get(p.rank_id ?? "")?.sort_order ?? 999;
    const sorted = [...personnel].sort(
      (a, b) =>
        rankOrder(a) - rankOrder(b) ||
        (a.callsign ?? "~").localeCompare(b.callsign ?? "~", undefined, { numeric: true }) ||
        a.full_name.localeCompare(b.full_name),
    );
    return {
      personnel: sorted,
      ranks,
      positions,
      profiles,
      parTypes,
      subdivisions: subs.subdivisions,
      memberships: subs.memberships,
      leadership: subs.leadership,
      personById,
      rankById,
      profileById,
      subById,
      typeByKey,
      rankName: (id: string | null | undefined) => rankById.get(id ?? "")?.name ?? "No rank",
      personName: (id: string | null | undefined) => personById.get(id ?? "")?.full_name ?? "Unknown",
      userName: (id: string | null | undefined) => {
        if (!id) return "System";
        const profile = profileById.get(id);
        return profile?.display_name || profile?.email || "Unknown user";
      },
    };
  }, [personnel, ranks, positions, subs, profiles, parTypes]);
}

export function isFormer(person: Pick<Personnel, "employment_status">): boolean {
  return person.employment_status === "resigned" || person.employment_status === "terminated";
}
