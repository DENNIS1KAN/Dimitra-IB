#!/usr/bin/env node
// Prints the stored form of a password read from stdin, for FIRST_TUTORS
// (lib/first-tutors.ts):  printf '%s' 'the-password' | node scripts/hash-password.mjs
import { hashPassword } from "./create-admin.mjs";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const password = Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
if (password.length < 8) {
  console.error("The password must be at least 8 characters.");
  process.exit(1);
}
console.log(hashPassword(password));
