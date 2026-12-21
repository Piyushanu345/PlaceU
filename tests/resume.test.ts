import { describe, expect, it } from "vitest";
import { checkAts, emptySections, enhanceBullet, extractKeywords } from "@/lib/services/resume";

describe("ATS checker", () => {
  it("extracts tech keywords from a JD", () => {
    const kw = extractKeywords("We need a backend engineer with Node.js, MongoDB, Docker and REST API experience. Kubernetes is a plus.");
    expect(kw).toEqual(expect.arrayContaining(["node.js", "mongodb", "docker", "rest api", "kubernetes"]));
    expect(kw).not.toContain("rest");
  });

  it("scores matches and lists missing keywords", async () => {
    const s = emptySections({ fullName: "A", email: "a@b.c", phone: "1", summary: "Backend developer who builds APIs with Node.js and MongoDB every day." });
    s.skills = [{ id: "1", category: "Tools", items: "Node.js, MongoDB" }];
    const r = await checkAts(s, "Looking for Node.js, MongoDB, Docker and Kubernetes skills for our backend team. Docker experience required.");
    expect(r.matchedKeywords).toEqual(expect.arrayContaining(["node.js", "mongodb"]));
    expect(r.missingKeywords).toEqual(expect.arrayContaining(["docker", "kubernetes"]));
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThan(100);
  });
});

describe("bullet enhancer (offline rules)", () => {
  it("replaces weak openers and asks for metrics instead of inventing them", async () => {
    const r = await enhanceBullet("worked on a website for college fest", "", "");
    expect(r.improved.startsWith("Developed")).toBe(true);
    expect(r.needsMetric).toBe(true);
    expect(r.questions.length).toBeGreaterThan(0);
    expect(/\d/.test(r.improved)).toBe(false);
  });
  it("only uses numbers the student supplied", async () => {
    const r = await enhanceBullet("built a chat app", "", "used by 300 students");
    expect(r.improved).toContain("300");
  });
});

describe("keyword matching", () => {
  it("matches simple plurals", async () => {
    const s = emptySections({ summary: "Built REST APIs and microservices." });
    const r = await checkAts(s, "Experience with REST API design and microservice architecture. REST API skills required.");
    expect(r.matchedKeywords).toContain("rest api");
  });
});
