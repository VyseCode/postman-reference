import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export async function api<T>(
  action: () => Promise<T>,
  successStatus = 200,
) {
  try {
    return NextResponse.json(await action(), { status: successStatus });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Please check the request fields.", details: error.issues },
        { status: 400 },
      );
    }
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("API request failed", error);
    return NextResponse.json(
      { error: "The local workspace could not complete this action." },
      { status: 500 },
    );
  }
}

export async function readJson(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Request body must be valid JSON.");
  }
}
