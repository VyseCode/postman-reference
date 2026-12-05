import { z } from "zod";

const fieldSchema = z.object({
  key: z.string().trim().min(1).max(120),
  value: z.string().max(4000),
  enabled: z.boolean().default(true),
});

export const collectionCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(500).default(""),
});

export const collectionPatchSchema = collectionCreateSchema.partial();

export const folderCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const folderPatchSchema = z.object({
  folderId: z.string().min(1),
  name: z.string().trim().min(1).max(80),
});

export const requestCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  collectionId: z.string().regex(/^[a-f\d]{24}$/i),
  folderId: z.string().nullable().optional(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((path) => path.startsWith("/") && !path.startsWith("//") && !path.includes(".."), {
      message: "Use a relative route beginning with /.",
    }),
  params: z.array(fieldSchema).max(40).default([]),
  headers: z.array(fieldSchema).max(40).default([]),
  body: z.string().max(50000).default(""),
});

export const requestPatchSchema = requestCreateSchema
  .omit({ collectionId: true })
  .partial();

export const environmentCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  preset: z.enum(["local-demo"]),
});

export const environmentSelectSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});

export const sendSchema = z.object({
  requestId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  name: z.string().trim().min(1).max(100).default("Unsaved request"),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  path: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((path) => path.startsWith("/") && !path.startsWith("//") && !path.includes(".."), {
      message: "Only relative local mock routes are allowed.",
    }),
  params: z.array(fieldSchema).max(40).default([]),
  headers: z.array(fieldSchema).max(40).default([]),
  body: z.string().max(50000).default(""),
  environmentName: z.string().max(60).default("Local Demo"),
});

export const runSchema = z.object({
  collectionId: z.string().regex(/^[a-f\d]{24}$/i),
});

export const exampleSchema = z.object({
  name: z.string().trim().min(1).max(80),
  status: z.number().int().min(100).max(599),
  body: z.string().max(50000),
});
