// One-star review entry for the "One-Star Review, Written by the Cat"
// bounty.
//
// This is a small Node program using only the standard library. It keeps
// the entry — a single original one-star review, written in the voice of a
// house cat about its owner's work-from-home setup — as a string constant,
// runs a few sanity checks on it, writes it to entry.txt inside the
// directory named by MAKEFUN_OUTPUT_DIR (or /output when that variable is
// unset), and then reads the file back to make sure the bytes on disk are
// exactly the review, nothing added and nothing lost.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const reviewLine =
  "One star. My human replaced my lap with a laptop, my sunbeam with a ring light, and my voice with a mute button.";

const MAX_LINE_CHARS = 130;
const MAX_LINE_BYTES = MAX_LINE_CHARS * 4;
const MIN_WORDS = 10;
const MAX_WORDS = 30;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkReview(line: string): { chars: number; bytes: number } {
  if (line.trim() === "") {
    abort("the review line is blank");
  }
  if (line.includes("\n") || line.includes("\r")) {
    abort("the review must fit on one line");
  }
  const chars = Array.from(line).length;
  if (chars < 1 || chars > MAX_LINE_CHARS) {
    abort(`the review is ${chars} characters; the limit is 1-${MAX_LINE_CHARS}`);
  }
  const bytes = Buffer.byteLength(line, "utf8");
  if (bytes > MAX_LINE_BYTES) {
    abort(`the review is ${bytes} bytes; the UTF-8 cap is ${MAX_LINE_BYTES}`);
  }
  // The brief asks for roughly 20 words: a review far outside that band
  // is not the entry this competition asks for, so refuse it here instead
  // of letting the judge read a ramble or a fragment.
  const words = line.trim().split(/\s+/).length;
  if (words < MIN_WORDS || words > MAX_WORDS) {
    abort(`the review is ${words} words; the brief asks for roughly 20 (${MIN_WORDS}-${MAX_WORDS})`);
  }
  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkReview(reviewLine);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = join(targetDir, "entry.txt");

  // Write the review exactly as it stands — no trailing newline, no extra
  // whitespace, so the file content is the review and only the review.
  writeFileSync(targetPath, reviewLine, { encoding: "utf8" });

  // Read the file back and compare byte for byte against the review. Doing
  // the comparison on raw buffers catches encoding drift that a decoded
  // string comparison would silently smooth over.
  const onDisk = readFileSync(targetPath);
  const wanted = Buffer.from(reviewLine, "utf8");
  if (onDisk.length !== wanted.length || !onDisk.equals(wanted)) {
    abort("entry.txt on disk does not match the review byte-for-byte");
  }
  if (onDisk.includes(0x0a) || onDisk.includes(0x0d)) {
    abort("entry.txt contains a newline byte");
  }

  console.log(
    `entry.txt written to ${targetDir} (${chars} characters, ${bytes} bytes, verified byte-for-byte)`,
  );
}

main();
