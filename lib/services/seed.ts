import { Quiz } from "@/models/Quiz";
import { Resource } from "@/models/Resource";
import { QUIZ_SEED } from "../seed/quizzes";
import { RESOURCE_SEED } from "../seed/resources";

const flag = globalThis as unknown as { __placeuSeeded?: Promise<void> };

async function runSeed() {
  const [resourceCount, quizCount] = await Promise.all([Resource.estimatedDocumentCount(), Quiz.estimatedDocumentCount()]);
  if (resourceCount < RESOURCE_SEED.length) {
    await Resource.bulkWrite(
      RESOURCE_SEED.map((r) => ({
        updateOne: {
          filter: { url: r.url },
          update: { $setOnInsert: { subtopics: [], tags: [], qualityScore: 7, ...r } },
          upsert: true,
        },
      })),
    );
  }
  if (quizCount < QUIZ_SEED.length) {
    await Quiz.bulkWrite(
      QUIZ_SEED.map((qz) => ({
        updateOne: {
          filter: { topic: qz.topic },
          update: { $setOnInsert: { ...qz, difficulty: "medium" } },
          upsert: true,
        },
      })),
    );
  }
}

/** Idempotently seeds the curated resource library and quiz bank (once per process). */
export function ensureSeeded(): Promise<void> {
  if (!flag.__placeuSeeded) {
    flag.__placeuSeeded = runSeed().catch((e) => {
      flag.__placeuSeeded = undefined;
      throw e;
    });
  }
  return flag.__placeuSeeded;
}
