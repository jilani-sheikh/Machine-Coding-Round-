import mongoose from "mongoose";
import { NextResponse } from "next/server";

/**
 * Generates the next sequential readable identifier (e.g. STU-1001, FAC-1001, CRS-1001).
 */
export async function generateNextId(Model, idField, prefix) {
  const docs = await Model.find({}, { [idField]: 1, _id: 0 }).lean();
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let maxNumber = 1000;

  for (const doc of docs) {
    const val = doc[idField];
    if (typeof val === "string") {
      const match = val.match(pattern);
      if (match) {
        const parsed = parseInt(match[1], 10);
        if (parsed > maxNumber) {
          maxNumber = parsed;
        }
      }
    }
  }

  const nextNumber = maxNumber + 1;
  return `${prefix}-${String(nextNumber).padStart(4, "0")}`;
}

/**
 * Escapes special regex characters for safe case-insensitive substring matching.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validates that a dynamic route parameter is a valid MongoDB ObjectId.
 */
export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Converts Mongoose validation and duplicate key errors into structured JSON responses.
 */
export function handleApiError(error, duplicateMessages = {}) {
  if (error?.code === 11000) {
    const duplicateFields = Object.keys(error.keyPattern || error.keyValue || {});
    const field = duplicateFields[0];
    const message =
      (field && duplicateMessages[field]) ||
      (field
        ? `${field.charAt(0).toUpperCase() + field.slice(1)} already exists.`
        : "Duplicate record already exists.");

    return NextResponse.json(
      { error: message, field },
      { status: 400 }
    );
  }

  if (error?.name === "ValidationError") {
    const fieldErrors = {};
    for (const [key, val] of Object.entries(error.errors || {})) {
      fieldErrors[key] = val.message;
    }
    const firstMessage =
      Object.values(fieldErrors)[0] || "Validation failed for submitted data.";

    return NextResponse.json(
      { error: firstMessage, errors: fieldErrors },
      { status: 400 }
    );
  }

  if (error?.name === "CastError") {
    return NextResponse.json(
      { error: "Invalid identifier or field value provided." },
      { status: 400 }
    );
  }

  console.error("API Error:", error);
  return NextResponse.json(
    { error: error?.message || "Internal server error." },
    { status: 500 }
  );
}
