#!/usr/bin/env node
/**
 * 블로그 이미지 생성기
 * Nano Banana Pro (Gemini 3 Pro Image) REST API 직접 호출.
 * 외부 의존성 없음 — Node 20+ 내장 fetch 사용.
 *
 * 브랜드 시스템은 환경 변수로 주입 (/setup-domain이 .env에 자동 작성):
 *   BRAND_NAME      — 이미지에 박힐 브랜드명 (정확한 표기, 대소문자 그대로)
 *   BRAND_BG_COLOR  — 배경색 hex (기본 #F7F6F2)
 *   BRAND_FG_COLOR  — 본문 텍스트 hex (기본 #1A1A1A)
 *   BRAND_ACCENT    — 포인트 색 hex (기본 #D97A3A)
 *
 * Usage:
 *   GEMINI_API_KEY=xxx node scripts/generate-images.js \
 *     --title "..." --keyword "..." \
 *     --points "p1|||p2|||p3" \
 *     --quote "..." \
 *     --steps "s1|||s2|||s3" \
 *     --output "output/folder/images" \\
 *     [--only thumbnail,quote-card]
 */

import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// 생성할 이미지 종류. knowledge/image-config.json 으로 버전별 조정,
// --only 플래그로 1회성 override. 설정이 없으면 4종 전부(기존 동작).
const ALL_IMAGES = [
  'thumbnail',
  'infographic',
  'quote-card',
  'process',
  'ig-story',      // 9:16 인스타 스토리
  'carousel-cover', // 1:1 캐러셀 커버
];

async function loadImageSet() {
  try {
    const raw = await readFile(join(REPO_ROOT, 'knowledge', 'image-config.json'), 'utf8');
    const cfg = JSON.parse(raw);
    if (Array.isArray(cfg.images) && cfg.images.length) return cfg.images;
  } catch {
    /* 설정 없으면 기본값 */
  }
  return ALL_IMAGES;
}

// ────────────────────────────────────────────────
// CLI 파싱
// ────────────────────────────────────────────────
function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

const splitList = (s) =>
  (s || '')
    .split('|||')
    .map((x) => x.trim())
    .filter(Boolean);

// ────────────────────────────────────────────────
// 브랜드 시스템 (환경 변수 기반 — /setup-domain이 설정)
// ────────────────────────────────────────────────
const BRAND_NAME = process.env.BRAND_NAME || 'YOUR BRAND';
const BG_COLOR   = process.env.BRAND_BG_COLOR || '#F7F6F2';
const FG_COLOR   = process.env.BRAND_FG_COLOR || '#1A1A1A';
const ACCENT     = process.env.BRAND_ACCENT   || '#D97A3A';

const BRAND_STYLE = [
  'Minimal Korean editorial infographic design',
  `off-white background (${BG_COLOR}), deep charcoal (${FG_COLOR}) text, single point color (${ACCENT})`,
  'premium clean sans-serif typography (Pretendard-like)',
  'generous whitespace, clear visual hierarchy',
  'information-diagram first: prefer charts, tables, flow nodes, comparison layouts over decorative illustration',
  'NO people, NO stock-photo aesthetic, NO random clutter, NO fake logos, NO watermark, NO heavy gradient or glow',
  'Korean text must render perfectly legible and sharp',
  `The only brand name shown is exactly "${BRAND_NAME}" — use this exact spelling and capitalization`,
].join('. ');

function thumbnailPrompt({ title, keyword }) {
  return [
    `Create a 16:9 Korean blog thumbnail — editorial infographic style, not an illustration.`,
    `Large bold Korean headline (must be perfectly legible): "${title}"`,
    `Small pill-shaped tag in top-left corner with text: "${keyword}"`,
    `Bottom-right corner small label: "${BRAND_NAME}"`,
    `Add one subtle visual element that hints at data/diagram (e.g., a small bar chart, numbered badge, or flow arrow) — not a photo.`,
    BRAND_STYLE,
    `Layout: headline left-aligned, diagram element right side, balanced negative space.`,
  ].join('\n');
}

function infographicPrompt({ keyword, points }) {
  const numbered = points
    .slice(0, 5)
    .map((p, i) => `${i + 1}. ${p}`)
    .join('\n');
  return [
    `Create a 2:3 vertical Korean infographic poster — pure information diagram, no decorative art.`,
    `Top title in Korean: "${keyword} 핵심 포인트"`,
    `Below the title, render these items as a vertical stack of numbered cards (rounded rectangles with a left accent bar), each with the number prominently displayed and the Korean text rendered clearly:`,
    numbered,
    `Bottom footer center: "${BRAND_NAME}"`,
    BRAND_STYLE,
    `Consistent spacing between cards, clear numeric hierarchy, no icons of people.`,
  ].join('\n');
}

function quoteCardPrompt({ quote, keyword }) {
  return [
    `Create a 1:1 square Korean quote card — clean editorial typography focus.`,
    `Small label at top in warm-orange: "${keyword}"`,
    `Center the large Korean quote in bold sans-serif (not serif), perfectly legible: "${quote}"`,
    `Bottom-right signature: "— ${BRAND_NAME}"`,
    `Oversized decorative quotation marks as faint background element (very low opacity).`,
    BRAND_STYLE,
    `No people, no photographic elements.`,
  ].join('\n');
}

function processPrompt({ keyword, steps }) {
  const numberedSteps = steps
    .slice(0, 6)
    .map((s, i) => `${i + 1}) ${s}`)
    .join('   →   ');
  return [
    `Create a 4:3 Korean horizontal process flow diagram — clean schematic, not an illustration.`,
    `Top title in Korean: "${keyword} 진행 프로세스"`,
    `Render this as a horizontal row of numbered pill-shaped nodes connected by arrows, each node containing its Korean label clearly:`,
    numberedSteps,
    `Each node: rounded rectangle with number badge + Korean label. Arrows between nodes in warm-orange.`,
    `Bottom-right corner: "${BRAND_NAME}"`,
    BRAND_STYLE,
    `Pure schematic diagram, no background imagery, no people.`,
  ].join('\n');
}

function igStoryPrompt({ title, keyword }) {
  return [
    `Create a 9:16 vertical Instagram Story graphic in Korean — editorial, text-forward, not an illustration.`,
    `Large bold Korean headline in the upper-middle third (must be perfectly legible): "${title}"`,
    `Small pill-shaped tag above the headline with text: "${keyword}"`,
    `Leave the top 15% and bottom 20% clear of text — those areas are covered by Instagram UI.`,
    `Bottom-center small label: "${BRAND_NAME}"`,
    BRAND_STYLE,
    `Single focal message, generous vertical whitespace, no people, no photographic elements.`,
  ].join('\n');
}

function carouselCoverPrompt({ title, keyword }) {
  return [
    `Create a 1:1 square Instagram carousel cover in Korean — bold editorial typography, not an illustration.`,
    `Dominant Korean headline filling the center, perfectly legible, broken across 2-3 lines: "${title}"`,
    `Small category label at top-left in the point color: "${keyword}"`,
    `Bottom-right corner: a small "1/N" style page indicator and the label "${BRAND_NAME}"`,
    `Add a thin accent rule under the headline for structure.`,
    BRAND_STYLE,
    `Designed to stop the scroll: high contrast, no clutter, no people, no photographic elements.`,
  ].join('\n');
}

// ────────────────────────────────────────────────
// Gemini 호출
// ────────────────────────────────────────────────
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-3-pro-image-preview';

async function generateOne(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  const body = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API ${res.status}: ${text.slice(0, 500)}`);
  }

  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inlineData?.data);
  if (!imgPart) {
    throw new Error(
      `No image in response: ${JSON.stringify(json).slice(0, 500)}`
    );
  }
  return Buffer.from(imgPart.inlineData.data, 'base64');
}

// ────────────────────────────────────────────────
// 메인
// ────────────────────────────────────────────────
async function main() {
  const args = parseArgs(process.argv);
  const { title, keyword, quote, output } = args;
  const points = splitList(args.points);
  const steps = splitList(args.steps);

  if (!title || !keyword || !output) {
    console.error(
      'Usage: --title <t> --keyword <k> --output <dir> [--points a|||b] [--quote q] [--steps a|||b]'
    );
    process.exit(2);
  }
  if (!process.env.GEMINI_API_KEY) {
    console.error('ERROR: GEMINI_API_KEY environment variable is required.');
    process.exit(1);
  }

  await mkdir(output, { recursive: true });

  const jobs = [
    { name: 'thumbnail', prompt: thumbnailPrompt({ title, keyword }) },
    {
      name: 'infographic',
      prompt: infographicPrompt({
        keyword,
        points: points.length ? points : [keyword],
      }),
    },
    {
      name: 'quote-card',
      prompt: quoteCardPrompt({
        quote: quote || title,
        keyword,
      }),
    },
    {
      name: 'process',
      prompt: processPrompt({
        keyword,
        steps: steps.length ? steps : ['리서치', '기획', '제작', '검수'],
      }),
    },
    { name: 'ig-story', prompt: igStoryPrompt({ title, keyword }) },
    { name: 'carousel-cover', prompt: carouselCoverPrompt({ title, keyword }) },
  ];

  const wanted = args.only
    ? String(args.only).split(',').map((x) => x.trim()).filter(Boolean)
    : await loadImageSet();

  const unknown = wanted.filter((n) => !ALL_IMAGES.includes(n));
  if (unknown.length) {
    console.error(`ERROR: 알 수 없는 이미지 종류: ${unknown.join(', ')}`);
    console.error(`  사용 가능: ${ALL_IMAGES.join(', ')}`);
    process.exit(2);
  }

  const selected = jobs.filter((j) => wanted.includes(j.name));
  console.log(`생성 대상 ${selected.length}장: ${selected.map((j) => j.name).join(', ')}\n`);

  let okCount = 0;
  const errors = [];

  for (const job of selected) {
    try {
      console.log(`[generate] ${job.name} ...`);
      const buf = await generateOne(job.prompt);
      const path = join(output, `${job.name}.png`);
      await writeFile(path, buf);
      console.log(`  ✓ ${path} (${buf.length} bytes)`);
      okCount++;
    } catch (e) {
      console.error(`  ✗ ${job.name}: ${e.message}`);
      errors.push({ name: job.name, error: e.message });
    }
  }

  console.log(`\nDone: ${okCount}/${selected.length} images saved to ${output}`);
  if (errors.length === selected.length) process.exit(1);
}

main().catch((e) => {
  console.error('Fatal:', e);
  process.exit(1);
});
