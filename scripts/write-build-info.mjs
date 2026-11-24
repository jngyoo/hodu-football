import {writeFileSync} from 'node:fs';
const sha=process.env.VERCEL_GIT_COMMIT_SHA;
const commit=/^[a-f0-9]{40}$/i.test(sha??'')?sha:null;
writeFileSync(new URL('../dist/build-info.mjs',import.meta.url),`export const BUILD = ${JSON.stringify({commit})};\n`);
