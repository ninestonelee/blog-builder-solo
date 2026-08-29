#!/usr/bin/env node
/**
 * 블로그 품질 검증기 — 네이버 저품질 트리거 사전 검사.
 *
 * 검사 항목과 임계값은 knowledge/quality-config.json 에서 읽습니다.
 * 설정 파일이 없으면 아래 DEFAULT_CONFIG(원본 7항목 기준)로 동작합니다.
 *
 * Usage: node scripts/quality-check.js --file post.md [--keyword "병원 마케팅"]
 */

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const DEFAULT_CONFIG = {
  minChars: 1500,
  keyword: { min: 5, max: 12 },
  imageMarkerMin: 4,
  maxEndingRun: 3,
  maxConjunctionRatio: 5,
  hashtagMin: 10,
  checks: [
    'charCount',
    'keyword',
    'endingRepeat',
    'imageMarker',
    'externalLink',
    'bannedWords',
    'conjunctionRatio',
  ],
};

async function loadConfig() {
  try {
    const raw = await readFile(
      join(REPO_ROOT, 'knowledge', 'quality-config.json'),
      'utf8'
    );
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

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

const stripHtml = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();

const BANNED = ['최고', '최저', '최상', '무조건', '100%', '절대', '완벽'];
const CONJUNCTIONS = ['또한', '그리고', '더불어', '아울러'];

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 각 검사기는 ctx를 받아 { name, pass, detail } 또는
 * { name, skip: true, detail } 을 돌려줍니다. null이면 항목 자체를 건너뜁니다.
 */
const CHECKS = {
  charCount: ({ charCount, cfg }) => ({
    name: '글자수',
    pass: charCount >= cfg.minChars,
    detail: `공백제외 ${charCount}자 (목표 ≥ ${cfg.minChars})`,
  }),

  keyword: ({ text, keyword, cfg }) => {
    if (!keyword) return null;
    // 폴더명에서 역산한 키워드는 공백이 지워져 있습니다("1인 기업 브랜딩" → "1인기업브랜딩").
    // 본문은 띄어쓰기를 그대로 쓰므로, 글자 사이 공백을 무시하고 셉니다.
    const pattern = keyword
      .replace(/\s+/g, '')
      .split('')
      .map(escapeRe)
      .join('\\s*');
    const occurrences = (text.match(new RegExp(pattern, 'g')) || []).length;
    const totalWords = text.length / 2; // 한국어 대략 추정 (글자÷2)
    const density = (occurrences / totalWords) * 100;
    const { min, max } = cfg.keyword;
    return {
      name: '키워드 빈도',
      pass: occurrences >= min && occurrences <= max,
      detail: `"${keyword}" ${occurrences}회 (권장 ${min}~${max}회), 추정밀도 ${density.toFixed(2)}%`,
    };
  },

  endingRepeat: ({ sentences, cfg }) => {
    let maxRun = 1;
    let runEnding = '';
    let cur = 1;
    let prev = '';
    for (const s of sentences) {
      const ending = s.trim().slice(-3);
      if (ending && ending === prev) {
        cur++;
        if (cur > maxRun) {
          maxRun = cur;
          runEnding = ending;
        }
      } else {
        cur = 1;
      }
      prev = ending;
    }
    return {
      name: '문장 어미 반복',
      pass: maxRun < cfg.maxEndingRun,
      detail:
        maxRun >= cfg.maxEndingRun
          ? `"${runEnding}" 어미 ${maxRun}회 연속 — 변주 필요`
          : `연속 ${cfg.maxEndingRun}회 이상 동일 어미 없음`,
    };
  },

  imageMarker: ({ raw, cfg }) => {
    const n = (raw.match(/\[IMAGE:/g) || []).length;
    return {
      name: '이미지 마커',
      pass: n >= cfg.imageMarkerMin,
      detail: `[IMAGE:] ${n}개 (권장 ≥ ${cfg.imageMarkerMin})`,
    };
  },

  externalLink: ({ raw }) => {
    const links = raw.match(/https?:\/\/[^\s"'<>)]+/g) || [];
    return {
      name: '외부 링크',
      pass: links.length === 0,
      detail:
        links.length === 0
          ? '외부 링크 없음'
          : `${links.length}개 발견 (저품질 트리거): ${links.slice(0, 3).join(', ')}`,
    };
  },

  bannedWords: ({ text }) => {
    const hits = BANNED.filter((w) => text.includes(w));
    return {
      name: '최상급/금칙어',
      pass: hits.length === 0,
      detail: hits.length === 0 ? '없음' : `발견: ${hits.join(', ')}`,
    };
  },

  conjunctionRatio: ({ text, sentences, cfg }) => {
    const conjCount = CONJUNCTIONS.reduce(
      (n, c) => n + (text.match(new RegExp(c, 'g')) || []).length,
      0
    );
    const ratio = sentences.length
      ? (conjCount / sentences.length) * 100
      : 0;
    return {
      name: '접속사 비율',
      pass: ratio <= cfg.maxConjunctionRatio,
      detail: `${conjCount}회 / ${sentences.length}문장 = ${ratio.toFixed(1)}% (목표 ≤ ${cfg.maxConjunctionRatio}%)`,
    };
  },

  // --- sns-marketer 전용 ---
  snsHook: ({ raw }) => {
    const n = (raw.match(/\[SNS_HOOK:/g) || []).length;
    return {
      name: 'SNS 훅 마커',
      pass: n >= 1,
      detail:
        n >= 1
          ? `[SNS_HOOK:] ${n}개`
          : '[SNS_HOOK:] 없음 — /blog-to-sns 변환 품질이 떨어집니다',
    };
  },

  hashtagCount: ({ metadata, cfg }) => {
    if (!metadata) {
      return {
        name: '해시태그 수',
        skip: true,
        detail: 'metadata.json 아직 없음 — 발행 준비 단계에서 재검사됩니다',
      };
    }
    const tags = metadata.hashtags || metadata.tags || [];
    return {
      name: '해시태그 수',
      pass: tags.length >= cfg.hashtagMin,
      detail: `${tags.length}개 (권장 ≥ ${cfg.hashtagMin}개)`,
    };
  },

  // --- ai-instructor 전용 ---
  learningObjective: ({ raw }) => {
    const ok = /학습\s*목표/.test(raw);
    return {
      name: '학습목표',
      pass: ok,
      detail: ok ? '학습목표 섹션 있음' : '학습목표 섹션 없음 — 교육 글 구조 위반',
    };
  },

  takeaway: ({ raw }) => {
    const ok = /TAKEAWAY/i.test(raw);
    return {
      name: 'TAKEAWAY',
      pass: ok,
      detail: ok ? 'TAKEAWAY 섹션 있음' : 'TAKEAWAY 섹션 없음 — 교육 글 구조 위반',
    };
  },

  courseLink: ({ raw }) => {
    const n = (raw.match(/\[COURSE_LINK/g) || []).length;
    return {
      name: 'COURSE_LINK',
      pass: n >= 1,
      detail:
        n >= 1
          ? `[COURSE_LINK:] ${n}개`
          : '[COURSE_LINK:] 없음 — 강의 유입 경로가 비어 있습니다',
    };
  },
};

async function loadMetadata(filePath) {
  try {
    const raw = await readFile(join(dirname(filePath), 'metadata.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.file) {
    console.error('Usage: --file <path> [--keyword <kw>]');
    process.exit(2);
  }

  const cfg = await loadConfig();
  const raw = await readFile(args.file, 'utf8');
  const isHtml = /<[a-z][\s\S]*>/i.test(raw);
  const text = isHtml ? stripHtml(raw) : raw;
  const metadata = await loadMetadata(args.file);

  const charCount = text.replace(/\s/g, '').length;
  const sentences = text.split(/[.!?。]\s*/).filter((s) => s.length > 5);
  const ctx = { text, raw, keyword: args.keyword, cfg, charCount, sentences, metadata };

  const results = [];
  for (const id of cfg.checks) {
    const fn = CHECKS[id];
    if (!fn) {
      console.error(`⚠️  알 수 없는 검사 항목: ${id} (건너뜀)`);
      continue;
    }
    const r = fn(ctx);
    if (r) results.push(r);
  }

  console.log(`\n📋 블로그 품질 리포트`);
  console.log(`파일: ${args.file}`);
  console.log(`형식: ${isHtml ? 'HTML' : 'Markdown/Text'}`);
  console.log(`총 ${sentences.length}문장, 공백제외 ${charCount}자`);
  console.log(`검사 ${results.length}항목\n`);

  let warnings = 0;
  for (const r of results) {
    const mark = r.skip ? '⏭️  SKIP' : r.pass ? '✅ PASS' : '⚠️  WARN';
    console.log(`${mark}  ${r.name.padEnd(14)} — ${r.detail}`);
    if (!r.skip && !r.pass) warnings++;
  }
  console.log(
    `\n결과: ${warnings === 0 ? '모든 검사 통과' : `${warnings}개 경고`}\n`
  );

  const reportPath = join(dirname(args.file), 'quality-report.json');
  await writeFile(
    reportPath,
    JSON.stringify(
      {
        file: args.file,
        keyword: args.keyword || null,
        charCount,
        sentences: sentences.length,
        results,
      },
      null,
      2
    )
  );
  console.log(`리포트 저장: ${reportPath}`);
}

main().catch((e) => {
  console.error('Fatal:', e);
  process.exit(1);
});
