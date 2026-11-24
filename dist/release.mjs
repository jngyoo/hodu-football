import {BUILD} from './build-info.mjs';
// Product releases are milestones, not a counter incremented for every edit.
export const RELEASE=Object.freeze({version:null,channel:'development',milestone:'첫 팀 경기'});
export const releaseLabel=()=>`${RELEASE.version??(RELEASE.channel==='preview'?'개발 프리뷰':'개발 버전')} · ${RELEASE.milestone} · ${BUILD.commit?.slice(0,7)||'local'}`;
