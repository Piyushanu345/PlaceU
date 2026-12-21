import { Types, type Model } from "mongoose";
import { ApiError } from "../api";

export function oid(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw new ApiError(400, "invalid_id", "Invalid id.");
  return new Types.ObjectId(id);
}

/** Loads a document owned by the user (by `userId` field) or throws 404. */
export async function ownedDoc<T>(model: Model<T>, id: string, userId: string) {
  const doc = await model.findOne({ _id: oid(id), userId: oid(userId) });
  if (!doc) throw new ApiError(404, "not_found", "Not found.");
  return doc;
}
