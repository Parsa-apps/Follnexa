#!/usr/bin/env node
/**
 * Follnexa static audit.
 *
 * A deliberately small, dependency-free guardrail that runs in CI. It does not
 * try to replace a full linter; it enforces the product/security invariants that
 * matter for this repository:
 *
 *   1. No fake-engagement or platform-circumvention features.
 *   2. No credential harvesting (Instagram/Meta passwords, session cookies).
 *   3. No obvious code-execution sinks or unsanitised HTML injection.
 *   4. No committed secrets.
 *
 * Exit code is non-zero when a violation is found so CI fails closed.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "src");
const skippedDirs = new Set(["node_modules", ".next", "coverage", ".git"]);
const sourceExtensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);

/** @type {{ name: string, pattern: RegExp, hint: string }[]} */
const rules = [
  {
    name: "fake-engagement",
    pattern:
      /\b(buy|sell|cheap|free)\s+(instagram\s+)?(followers|likes|views|comments|subscribers)\b|\bfollow[\s-]?for[\s-]?follow\b|\bfollow[\s-]?unfollow\b|\bf4f\b/i,
    hint: "Follnexa must never sell or automate fake followers, likes, views or comments.",
  },
  {
    name: "engagement-bot",
    pattern: /\b(auto[\s-]?(follow|like|comment|dm)|mass[\s-]?follow|engagement[\s-]?bot|bot[\s-]?farm)\b/i,
    hint: "Automated engagement and bot farms are out of scope by policy.",
  },
  {
    name: "platform-circumvention",
    pattern: /\b(bypass|circumvent|evade)\s+(the\s+)?(meta|instagram|facebook)\b|\bscrap(e|ing)\s+instagram\b/i,
    hint: "Do not implement features that circumvent platform restrictions.",
  },
  {
    // Identifier-style match only (instagramPassword, ig_password, meta_token…).
    // Marketing copy such as "we never collect Instagram passwords" is allowed.
    name: "credential-harvesting",
    pattern:
      /\b(instagram|ig|meta|facebook)[_-]?(password|passwd|otp|2fa|session[_-]?cookie|access[_-]?token)\b/i,
    hint: "Never collect or store Instagram/Meta passwords, OTPs or session cookies.",
  },
  {
    name: "code-execution",
    pattern: /\beval\s*\(|\bnew\s+Function\s*\(/,
    hint: "Dynamic code execution is not allowed in application code.",
  },
  {
    name: "unsafe-html",
    pattern: /dangerouslySetInnerHTML/,
    hint: "Render user content as text; do not inject raw HTML.",
  },
  {
    name: "committed-secret",
    pattern:
      /(?:service[_-]?role[_-]?key|secret[_-]?key|private[_-]?key)\s*[:=]\s*["'][A-Za-z0-9/+_-]{20,}["']/i,
    hint: "Secrets must come from environment variables, never source code.",
  },
];

/** @type {{ file: string, line: number, rule: string, hint: string }[]} */
const violations = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const info = statSync(full);
    if (info.isDirectory()) {
      if (!skippedDirs.has(entry)) walk(full);
      continue;
    }
    if (!sourceExtensions.has(path.extname(entry))) continue;
    if (/\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry)) continue;
    const lines = readFileSync(full, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      for (const rule of rules) {
        if (rule.pattern.test(line)) {
          violations.push({
            file: path.relative(process.cwd(), full),
            line: index + 1,
            rule: rule.name,
            hint: rule.hint,
          });
        }
      }
    });
  }
}

walk(root);

if (violations.length > 0) {
  console.error(`Static audit failed with ${violations.length} violation(s):\n`);
  for (const v of violations) {
    console.error(`  ${v.file}:${v.line}  [${v.rule}]`);
    console.error(`    ${v.hint}`);
  }
  process.exit(1);
}

console.log("Static audit passed: no fake-engagement, credential-harvesting or secret patterns found.");
