import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ appartement: vi.fn(), dates: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { appartement: { findUnique: mocks.appartement }, dateBloquee: { findMany: mocks.dates } } }));
import { GET } from "@/app/api/disponibilites/[slug]/route";

afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

describe("availability API", () => {
  it("includes today's blocked night and dates beyond one year", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-04T15:00:00Z"));
    mocks.appartement.mockResolvedValue({ id: "appart-1" });
    mocks.dates.mockImplementation(async ({ where }) => {
      const dates = [new Date("2026-10-04"), new Date("2028-01-01")];
      return dates.filter(date => date >= where.date.gte && (!where.date.lte || date <= where.date.lte)).map(date => ({ date }));
    });
    const response = await GET(new NextRequest("http://localhost/api/disponibilites/appart-1"), { params: Promise.resolve({ slug: "appart-1" }) });
    expect(await response.json()).toEqual({ dates: ["2026-10-04", "2028-01-01"] });
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
