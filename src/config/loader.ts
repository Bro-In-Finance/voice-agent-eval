/**
 * voice-agent-eval
 * Copyright 2026 Bro In Finance Ltd
 * Licensed under Apache-2.0
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { vaeConfigSchema } from './schema.js';
import { DEFAULT_EVALUATION } from './defaults.js';
import type { VaeConfig, EvalCase } from '../types.js';

/**
 * Interpolate ${ENV_VAR} references in a string with process.env values.
 */
function interpolateEnv(value: string): string {
  return value.replace(/\$\{([^}]+)\}/g, (_, envVar: string) => {
    const val = process.env[envVar];
    if (val === undefined) {
      throw new Error(
        `Environment variable \${${envVar}} is not set. ` +
          `Set it with: export ${envVar}="your-value"`
      );
    }
    return val;
  });
}

/**
 * Recursively walk an object/array and interpolate env vars in all strings.
 */
function interpolateDeep(obj: unknown): unknown {
  if (typeof obj === 'string') return interpolateEnv(obj);
  if (Array.isArray(obj)) return obj.map(interpolateDeep);
  if (obj !== null && typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      result[key] = interpolateDeep(value);
    }
    return result;
  }
  return obj;
}

/**
 * Load and validate a VAE config from a YAML or JSON file.
 */
export async function loadConfig(configPath: string): Promise<VaeConfig> {
  const absPath = resolve(configPath);

  if (!existsSync(absPath)) {
    throw new Error(`Config file not found: ${absPath}`);
  }

  const raw = readFileSync(absPath, 'utf-8');
  const ext = absPath.toLowerCase();

  let parsed: unknown;
  if (ext.endsWith('.yaml') || ext.endsWith('.yml')) {
    parsed = parseYaml(raw);
  } else if (ext.endsWith('.json')) {
    parsed = JSON.parse(raw);
  } else {
    // Try YAML first, fall back to JSON
    try {
      parsed = parseYaml(raw);
    } catch {
      parsed = JSON.parse(raw);
    }
  }

  // Interpolate environment variables
  const interpolated = interpolateDeep(parsed);

  // Apply defaults
  const withDefaults = applyDefaults(interpolated as Record<string, unknown>);

  // Validate with Zod
  const validated = vaeConfigSchema.parse(withDefaults);

  // Load cases from file if specified
  let cases: EvalCase[] = validated.cases || [];
  if (validated.casesFile) {
    const casesPath = resolve(dirname(absPath), validated.casesFile);
    if (!existsSync(casesPath)) {
      throw new Error(`Cases file not found: ${casesPath}`);
    }
    const casesRaw = readFileSync(casesPath, 'utf-8');
    const casesData = JSON.parse(casesRaw);
    const fileCases: EvalCase[] = casesData.cases || casesData;
    cases = [...cases, ...fileCases];
  }

  return { ...validated, cases } as VaeConfig;
}

function applyDefaults(obj: Record<string, unknown>): Record<string, unknown> {
  if (!obj.evaluation) {
    obj.evaluation = DEFAULT_EVALUATION;
  } else {
    const eval_ = obj.evaluation as Record<string, unknown>;
    if (!eval_.judges) eval_.judges = DEFAULT_EVALUATION.judges;
    if (!eval_.thresholds) eval_.thresholds = DEFAULT_EVALUATION.thresholds;
    if (!eval_.weights) eval_.weights = DEFAULT_EVALUATION.weights;
  }

  if (!obj.reporters) {
    obj.reporters = [{ type: 'json' }];
  }

  return obj;
}

/**
 * Validate a config file without loading cases or interpolating env vars.
 * Returns validation errors if any.
 */
export function validateConfig(
  configPath: string
): { valid: boolean; errors?: string[] } {
  const absPath = resolve(configPath);
  if (!existsSync(absPath)) {
    return { valid: false, errors: [`Config file not found: ${absPath}`] };
  }

  try {
    const raw = readFileSync(absPath, 'utf-8');
    const ext = absPath.toLowerCase();
    let parsed: unknown;

    if (ext.endsWith('.yaml') || ext.endsWith('.yml')) {
      parsed = parseYaml(raw);
    } else {
      parsed = JSON.parse(raw);
    }

    const withDefaults = applyDefaults(
      parsed as Record<string, unknown>
    );
    vaeConfigSchema.parse(withDefaults);
    return { valid: true };
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'issues' in err) {
      const zodErr = err as { issues: { path: (string | number)[]; message: string }[] };
      return {
        valid: false,
        errors: zodErr.issues.map(
          (i) => `${i.path.join('.')}: ${i.message}`
        ),
      };
    }
    return {
      valid: false,
      errors: [err instanceof Error ? err.message : String(err)],
    };
  }
}
