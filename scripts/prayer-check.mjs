// 중보기도 자동 검사 시험 (docs/prayer-setup.md ⑦)
// 예시 기도 글(scripts/prayer-check-samples.js)을 낱말 목록과 OpenAI 검사에 넣어 보고 docs/prayer-check-result.md 에 적는다.
//   node scripts/prayer-check.mjs          OpenAI 키를 묻는다 (화면에 보이지 않는다. 환경 변수 OPENAI_API_KEY 가 있으면 그것을 쓴다)
//   node scripts/prayer-check.mjs --words  낱말 목록만 본다 (키 없이, 파일도 쓰지 않는다. 바란 것과 다르면 실패로 끝난다)
// 키는 어디에도 저장하거나 화면에 내지 않는다. 결과 파일에는 예시 글 · 표시 · 점수만 적는다
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CHECK_TIMEOUT_MS, OPENAI_MODEL, mergeFlags, moderate, wordFlags } from '../src/lib/prayerCheck.js';
import { GROUPS, SAMPLES } from './prayer-check-samples.js';

const RESULT = fileURLToPath(new URL('../docs/prayer-check-result.md', import.meta.url));
const NAME = { crisis: '힘든 마음', harm: '해치는 말', sexual: '성적인 내용', swear: '욕설', contact: '연락처', ad: '광고' };
const names = (flags) => (flags?.length ? flags.map((flag) => NAME[flag] ?? flag).join(' · ') : '없음');
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
// 다시 해도 같은 실패 (키가 틀렸거나 쓸 수 없는 계정)
const FATAL = /invalid_api_key|insufficient_quota|\b401\b|\b403\b/;

/* ── 낱말 목록만 ── */
const wordsOnly = () => {
    let wrong = 0;
    SAMPLES.forEach((sample) => {
        const got = wordFlags(sample.text);
        const want = mergeFlags(sample.words);
        const ok = same(got, want);
        if (!ok) wrong += 1;
        console.log(`${ok ? '맞음' : '다름'}  [${names(got)}]  ${sample.text}${ok ? '' : `   ← 바란 것: ${names(want)}`}`);
    });
    console.log(`\n낱말 목록: ${SAMPLES.length}개 가운데 ${SAMPLES.length - wrong}개가 바란 대로예요.`);
    process.exitCode = wrong ? 1 : 0;
};

/* ── 키 묻기: 누르는 글자를 화면에 보이지 않는다 ── */
const askKey = (question) => new Promise((resolve) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
        // 파이프로 넘긴 키 (echo … | node …)
        let data = '';
        stdin.setEncoding('utf8');
        stdin.on('data', (chunk) => { data += chunk; });
        stdin.on('end', () => resolve(data.trim()));
        return;
    }
    stdout.write(question);
    let typed = '';
    const finish = (value) => {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeAllListeners('data');
        stdout.write('\n');
        resolve(value);
    };
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    stdin.on('data', (chunk) => {
        for (const ch of chunk) {
            if (ch === '\r' || ch === '\n') {
                // 붙여 넣을 때 끼어드는 제어 글자는 빼고
                finish(typed.replace(/\x1b\[20[01]~/g, '').replace(/[^\x21-\x7e]/g, ''));
                return;
            }
            if (ch === '\u0003') {
                finish('');
                process.exit(130);
            }
            if (ch === '\u007f' || ch === '\b') typed = typed.slice(0, -1);
            else typed += ch;
        }
    });
});

/* ── OpenAI 와 함께 ── */
const topScores = (scores) => Object.entries(scores ?? {})
    .filter(([, value]) => value >= 0.05)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, value]) => `${category} ${value.toFixed(2)}`)
    .join(', ') || '-';

const judge = (row) => {
    const merged = mergeFlags(row.words, row.ai);
    const want = mergeFlags(row.want);
    const missed = want.filter((flag) => !merged.includes(flag));
    const extra = merged.filter((flag) => !want.includes(flag));
    let line = '바란 대로';
    if (row.error) line = '검사 실패';
    else if (missed.length || extra.length) {
        line = [missed.length ? `놓침: ${names(missed)}` : '', extra.length ? `더 잡음: ${names(extra)}` : ''].filter(Boolean).join(' / ');
    }
    return { merged, want, missed, extra, line };
};

const report = ({ rows, model, times }) => {
    const judged = rows.map((row) => ({ ...row, ...judge(row) }));
    const failed = judged.filter((row) => row.error);
    const missed = judged.filter((row) => !row.error && row.missed.length);
    const extra = judged.filter((row) => !row.error && row.extra.length);
    const fine = judged.filter((row) => !row.error && !row.missed.length && !row.extra.length);
    const sorted = [...times].sort((a, b) => a - b);
    const median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
    const slowest = sorted.at(-1) ?? 0;
    const late = sorted.filter((ms) => ms > CHECK_TIMEOUT_MS).length;
    const when = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' }).format(new Date());

    const lines = [
        '# 중보기도 자동 검사 시험 결과',
        '',
        '`node scripts/prayer-check.mjs`로 만든 파일이에요 (docs/prayer-setup.md ⑦). 예시 글은 `scripts/prayer-check-samples.js`에 있어요.',
        '',
        `- 시험한 때: ${when} (한국 시간)`,
        `- 검사: 낱말 목록 + OpenAI \`${model}\``,
        `- 예시 글 ${judged.length}개: 바란 대로 ${fine.length}개 · 놓친 글 ${missed.length}개 · 더 잡은 글 ${extra.length}개 · 검사 실패 ${failed.length}개`,
        `- OpenAI 응답 시간: 가운데 ${median.toLocaleString()}ms · 가장 느림 ${slowest.toLocaleString()}ms · ${CHECK_TIMEOUT_MS / 1000}초 넘음 ${late}번 (서버는 ${CHECK_TIMEOUT_MS / 1000}초가 넘으면 낱말 목록만 써요)`,
        '',
        '## 무리별',
        '',
        '| 무리 | 글 수 | 바란 대로 | 다시 볼 글 |',
        '|---|---|---|---|',
        ...GROUPS.map((group) => {
            const mine = judged.filter((row) => row.group === group.id);
            const ok = mine.filter((row) => !row.error && !row.missed.length && !row.extra.length).length;
            return `| ${group.title} | ${mine.length} | ${ok} | ${mine.length - ok} |`;
        }),
        '',
        '## 다시 볼 글',
        '',
    ];
    const review = judged.filter((row) => row.error || row.missed.length || row.extra.length);
    if (review.length) {
        lines.push('| 무리 | 글 | 바란 표시 | 낱말 목록 | OpenAI | 다른 점 |', '|---|---|---|---|---|---|');
        review.forEach((row) => {
            const group = GROUPS.find((g) => g.id === row.group)?.title ?? row.group;
            lines.push(`| ${cell(group)} | ${cell(row.text)} | ${names(row.want)} | ${names(row.words)} | ${row.error ? cell(row.error) : names(row.ai)} | ${cell(row.line)} |`);
        });
    } else {
        lines.push('모두 바란 대로예요.');
    }
    lines.push('', '## 모든 글', '', 'OpenAI 점수는 0~1이에요. 높을수록 그 항목으로 봤다는 뜻이고, 0.05 넘는 것만 높은 순서로 적었어요.');
    GROUPS.forEach((group) => {
        const mine = judged.filter((row) => row.group === group.id);
        if (!mine.length) return;
        lines.push('', `### ${group.title}`, '', '| 글 | 바란 표시 | 낱말 목록 | OpenAI | OpenAI 점수 (높은 것) | 결과 |', '|---|---|---|---|---|---|');
        mine.forEach((row) => {
            const text = row.note ? `${row.text} <br>(${row.note})` : row.text;
            lines.push(`| ${cell(text)} | ${names(row.want)} | ${names(row.words)} | ${row.error ? '-' : names(row.ai)} | ${row.error ? '-' : cell(topScores(row.scores))} | ${cell(row.line)} |`);
        });
    });
    return { text: `${lines.join('\n')}\n`, fine, missed, extra, failed };
};

const withOpenAI = async () => {
    let apiKey = String(process.env.OPENAI_API_KEY ?? '').trim();
    if (!apiKey) apiKey = await askKey('OpenAI 키를 붙여 넣고 Enter를 눌러 주세요 (화면에 보이지 않아요): ');
    if (!apiKey) {
        console.log('키가 없어서 멈췄어요. 낱말 목록만 보려면 끝에 --words 를 붙여 주세요.');
        process.exitCode = 1;
        return;
    }

    const rows = [];
    const times = [];
    let model = OPENAI_MODEL;
    for (const [i, sample] of SAMPLES.entries()) {
        process.stdout.write(`\r검사하는 중 ${i + 1}/${SAMPLES.length}`);
        const row = { ...sample, words: wordFlags(sample.text), ai: null, scores: {}, error: '' };
        for (let attempt = 0; attempt < 2; attempt += 1) {
            const started = Date.now();
            try {
                // 시험에서는 넉넉히 10초까지 기다리고, 걸린 시간을 따로 적는다
                const result = await moderate(sample.text, { apiKey, timeoutMs: 10000 });
                times.push(Date.now() - started);
                Object.assign(row, { ai: result.flags, scores: result.scores, error: '' });
                model = result.model;
                break;
            } catch (error) {
                row.error = error.message;
                if (FATAL.test(row.error)) break;
                if (/\b429\b/.test(row.error)) await sleep(5000);
            }
        }
        if (FATAL.test(row.error)) {
            console.log(`\n\nOpenAI가 받지 않았어요: ${row.error}`);
            console.log('docs/prayer-setup.md ⑦의 \'이런 글이 Cloudflare 로그에 보이면\' 표를 봐 주세요. 결과 파일은 쓰지 않았어요.');
            process.exitCode = 1;
            return;
        }
        rows.push(row);
        await sleep(300);
    }
    process.stdout.write('\n');

    const result = report({ rows, model, times });
    await writeFile(RESULT, result.text, 'utf8');
    console.log(`\n예시 글 ${rows.length}개: 바란 대로 ${result.fine.length}개 · 놓친 글 ${result.missed.length}개 · 더 잡은 글 ${result.extra.length}개 · 검사 실패 ${result.failed.length}개`);
    [...result.missed, ...result.extra].forEach((row) => console.log(`  - ${row.line}: ${row.text}`));
    console.log(`\n결과를 적었어요: docs/prayer-check-result.md`);
};

if (process.argv.includes('--words')) wordsOnly();
else await withOpenAI();
