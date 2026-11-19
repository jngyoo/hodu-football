// Review-only capture of actual rendered frames and current dialogue, never simulated input.
export function introRecorder(source,caption){
 if(!new URLSearchParams(location.search).has('record'))return ()=>{};
 const panel=document.createElement('div');panel.style.cssText='position:fixed;right:12px;top:65px;z-index:1000;background:#fff9ee;padding:8px;border-radius:12px;font:12px sans-serif';
 panel.innerHTML='<button type="button">도입부 녹화 끝내기</button> <a hidden download="Hodu-v18-intro.webm">도입부 녹화 저장</a>';document.body.append(panel);
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=720;const ctx=canvas.getContext('2d'),chunks=[];
 let recording=true,recorder;try{recorder=new MediaRecorder(canvas.captureStream(24),{mimeType:'video/webm',videoBitsPerSecond:2000000});}catch{panel.remove();return ()=>{};}
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{const link=panel.querySelector('a');link.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));link.hidden=false;recorder.stream.getTracks().forEach(t=>t.stop());};
 panel.querySelector('button').onclick=()=>{if(recording){recording=false;recorder.stop();panel.querySelector('button').disabled=true;}};recorder.start(500);
 return ()=>{if(!recording)return;ctx.drawImage(source,0,0,960,720);ctx.fillStyle='#fff9eeef';ctx.fillRect(0,620,960,100);ctx.fillStyle='#30483e';ctx.font='20px Arial';ctx.fillText('HODU v18 · 신발끈 → 첫 터치다운 → 1:1',24,651);ctx.fillText(caption(),24,688,910);};
}
