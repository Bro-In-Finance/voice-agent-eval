/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { z } from 'zod';

const connectionSchema = z.object({
  endpoint: z.string().optional(),
  auth: z
    .object({
      type: z.enum(['bearer', 'cookie', 'custom']),
      token: z.string().optional(),
      cookie: z.string().optional(),
      headers: z.record(z.string()).optional(),
    })
    .optional(),
  apiKey: z.string().optional(),
  model: z.string().optional(),
  voice: z.string().optional(),
});

const pathSchema = z.object({
  id: z.string(),
  type: z.enum(['text', 'voice']),
  connection: connectionSchema,
});

const roleCredentialsSchema = z.object({
  endpoint: z.string(),
  email: z.string(),
  password: z.string(),
});

const authSchema = z.object({
  roles: z.record(roleCredentialsSchema).optional(),
});

const judgeSchema = z.object({
  type: z.enum(['llm', 'regex', 'composite']),
  config: z.object({
    model: z.string().optional(),
    temperature: z.number().min(0).max(2).optional(),
    patterns: z.record(z.string()).optional(),
  }),
});

const evaluationSchema = z.object({
  judges: z.array(judgeSchema).min(1),
  thresholds: z.object({
    perDimension: z.number().min(0).max(1),
    aggregate: z.number().min(0).max(1),
  }),
  weights: z.object({
    tool_selection: z.number().min(0).max(1),
    relevance: z.number().min(0).max(1),
    compliance: z.number().min(0).max(1),
    hallucination: z.number().min(0).max(1),
  }),
});

const parityFeatureSchema = z.object({
  name: z.string(),
  testRef: z.string().optional(),
});

const parityCategorySchema = z.object({
  name: z.string(),
  features: z.array(parityFeatureSchema),
});

const paritySchema = z.object({
  paths: z.array(z.string()).min(2),
  categories: z.array(parityCategorySchema),
});

const reporterSchema = z.object({
  type: z.enum(['json', 'junit', 'markdown', 'badge']),
  output: z.string().optional(),
});

const evalCaseSchema = z.object({
  id: z.string(),
  path: z.string(),
  category: z.string(),
  message: z.string(),
  description: z.string().optional(),
  expectedTool: z.string().optional(),
  expectedToolCount: z.number().int().positive().optional(),
  expectedBehavior: z.string().optional(),
  role: z.string().optional(),
  stubClassification: z
    .enum(['real', 'navigation_stub', 'fake_promise', 'mock_data', 'partial'])
    .optional(),
  tags: z.array(z.string()).optional(),
  timeout: z.number().int().positive().optional(),
});

export const vaeConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  paths: z.array(pathSchema).min(1),
  auth: authSchema.optional(),
  evaluation: evaluationSchema,
  toolAliases: z.record(z.array(z.string())).optional(),
  parity: paritySchema.optional(),
  cases: z.array(evalCaseSchema).optional(),
  casesFile: z.string().optional(),
  toolCatalog: z.record(z.array(z.string())).optional(),
  reporters: z.array(reporterSchema).optional(),
});

export type VaeConfigInput = z.infer<typeof vaeConfigSchema>;
