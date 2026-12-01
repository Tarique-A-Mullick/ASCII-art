(() => {
  const canvas = document.getElementById('artCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const sampleCanvas = document.createElement('canvas');
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  const imageInput = document.getElementById('imageInput');
  const emptyState = document.getElementById('emptyState');
  const density = document.getElementById('density');
  const contrast = document.getElementById('contrast');
  const motionToggle = document.getElementById('motionToggle');
  const cursorToggle = document.getElementById('cursorToggle');
  const glowToggle = document.getElementById('glowToggle');
  const downloadBtn = document.getElementById('downloadBtn');
  const recordBtn = document.getElementById('recordBtn');
  const canvasWrap = document.getElementById('canvasWrap');
  const fileName = document.getElementById('fileName');

  const palettes = {
    original: [],
    prism: ['#ff4f9a','#ff9c65','#ffd166','#b68cff','#68e1fd','#8df7d2'],
    neon: ['#00ffa3','#00d9ff','#5b8cff','#c46bff','#ff5ce1'],
    sunset: ['#ff4e50','#ff784f','#ffad5a','#f9d66b','#d95d9b'],
    ocean: ['#164e9a','#087ca7','#00b4d8','#4dd6c8','#b4f8c8'],
    mono: ['#737987','#aeb4c2','#e5e8ef','#ffffff'],
    aurora: ['#00f5a0','#00d9f5','#8b5cf6','#b8ffea'],
    candy: ['#ff70a6','#ff9770','#ffd670','#e9ff70','#b8f2e6'],
    cyberpunk: ['#ff00c8','#9d00ff','#00e5ff','#ff3cac'],
    forest: ['#164a41','#2d6a4f','#4c956c','#aacc00','#d8f3dc'],
    lavender: ['#7b2cbf','#9d4edd','#c77dff','#e0aaff','#f1c0e8'],
    fire: ['#7f0000','#c1121f','#ff4500','#ff8c00','#ffd000'],
    arctic: ['#caf0f8','#90e0ef','#48cae4','#4361ee','#ade8f4'],
    galaxy: ['#240046','#5a189a','#7b2cbf','#e0aaff','#00bbf9'],
    tropical: ['#00b4d8','#00f5d4','#b8f2e6','#f15bb5','#fee440'],
    gold: ['#6b4f00','#a67c00','#c99700','#ffe066','#fff3b0']
  };
  const glyphs = ' .,:;irsXA253hMHGS#9B&@';
  let image = null, imageUrl = null, currentPalette = 'original';
  let pointer = { x: -1000, y: -1000, active: false };
  let animationId = 0, startTime = performance.now(), recorder = null, chunks = [];
  let lastRender = 0;

  function drawPlaceholder() {
    ctx.fillStyle = '#080914'; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '22px monospace'; ctx.fillStyle = '#49445e';
    ctx.fillText('✳  PRISMTYPE', canvas.width/2, canvas.height/2);
  }

  function fitImage() {
    const W = sampleCanvas.width, H = sampleCanvas.height;
    sampleCtx.fillStyle = '#080914';
    sampleCtx.fillRect(0, 0, W, H);
    // "Contain" fit: show the complete photo without cropping any edge.
    const scale = Math.min(W / image.width, H / image.height);
    const w = image.width * scale, h = image.height * scale;
    sampleCtx.drawImage(image, (W - w) / 2, (H - h) / 2, w, h);
  }

  function sizeCanvasesForImage(img) {
    // Preserve every source ratio while keeping rendering dimensions manageable.
    const maxOutputSide = 1400;
    const outputScale = Math.min(1, maxOutputSide / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * outputScale));
    canvas.height = Math.max(1, Math.round(img.height * outputScale));

    const maxSampleSide = 700;
    const sampleScale = Math.min(1, maxSampleSide / Math.max(img.width, img.height));
    sampleCanvas.width = Math.max(1, Math.round(img.width * sampleScale));
    sampleCanvas.height = Math.max(1, Math.round(img.height * sampleScale));

    // Let the preview follow the photo's actual aspect ratio (portrait, landscape or square).
    canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
    document.getElementById('canvasInfo').textContent =
      `${img.width} × ${img.height} PX · ${canvas.width} × ${canvas.height} RENDER`;
  }

  function render(now = performance.now()) {
    animationId = requestAnimationFrame(render);
    if (!image) return;
    const elapsed = (now - startTime) / 1000;
    const cell = Number(density.value);
    const W = canvas.width, H = canvas.height;
    const sampleW = sampleCanvas.width, sampleH = sampleCanvas.height;
    const data = sampleCtx.getImageData(0,0,sampleW,sampleH).data;
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / (cell * 1.55));
    const sx = sampleW / cols, sy = sampleH / rows;
    const palette = palettes[currentPalette];
    const contrastValue = Number(contrast.value);
    ctx.fillStyle = '#070812'; ctx.fillRect(0,0,W,H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${Math.max(7, cell*1.25)}px "DM Mono", monospace`;
    ctx.shadowBlur = glowToggle.checked ? 7 : 0;
    const pointerX = pointer.x / canvasWrap.clientWidth * W;
    const pointerY = pointer.y / canvasWrap.clientHeight * H;
    const motion = motionToggle.checked;

    for (let row=0; row<rows; row++) {
      for (let col=0; col<cols; col++) {
        const px = Math.min(sampleW-1, Math.floor((col+.5)*sx));
        const py = Math.min(sampleH-1, Math.floor((row+.5)*sy));
        const idx = (py*sampleW+px)*4;
        let r=data[idx], g=data[idx+1], b=data[idx+2];
        let bright=(0.299*r+0.587*g+0.114*b)/255;
        bright = Math.max(0,Math.min(1,(bright-.5)*contrastValue+.5));
        const dx = col*cell + cell/2, dy = row*cell*1.55 + cell/2;
        let offsetX = 0, offsetY = 0;
        if (motion) {
          offsetX += Math.sin(elapsed*1.15 + row*.13 + col*.035)*1.35;
          offsetY += Math.cos(elapsed*.9 + col*.075)*1.05;
        }
        if (cursorToggle.checked && pointer.active) {
          const dist = Math.hypot(dx-pointerX,dy-pointerY);
          const influence = Math.max(0,1-dist/145);
          offsetX += (dx-pointerX)*.045*influence;
          offsetY += (dy-pointerY)*.045*influence;
        }
        const glyphIndex = Math.min(glyphs.length-1,Math.floor(bright*(glyphs.length-1)));
        const ch = glyphs[glyphIndex];
        if (ch === ' ') continue;
        let color;
        if (currentPalette === 'original') {
          // Use the sampled source pixel colour directly, without blending in a palette.
          color = `rgb(${r},${g},${b})`;
        } else {
          const colorIndex = Math.min(palette.length-1,Math.floor((col/cols*.48 + row/rows*.28 + bright*.65)*palette.length));
          color = palette[Math.max(0,colorIndex)];
          // Blend a little source-photo colour into artistic palettes.
          const tint = currentPalette === 'mono' ? 0.12 : 0.28;
          const pr = parseInt(color.slice(1,3),16), pg = parseInt(color.slice(3,5),16), pb = parseInt(color.slice(5,7),16);
          const mix = (a,c)=>Math.round(a*(1-tint)+c*tint);
          color = `rgb(${mix(pr,r)},${mix(pg,g)},${mix(pb,b)})`;
        }
        ctx.fillStyle = color;
        ctx.shadowColor = glowToggle.checked ? color : 'transparent';
        ctx.fillText(ch, dx+offsetX, dy+offsetY);
      }
    }
    ctx.shadowBlur = 0;
    if (now-lastRender > 1000) {
      document.getElementById('fpsLabel').textContent = motionToggle.checked ? 'ANIMATION ON' : 'ANIMATION PAUSED';
      lastRender = now;
    }
  }

  function loadFile(file) {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      alert('Please choose a JPG, PNG or WEBP image.'); return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      image = img;
      sizeCanvasesForImage(img);
      fitImage();
      emptyState.classList.add('hidden');
      fileName.textContent = file.name;
      downloadBtn.disabled = false; recordBtn.disabled = false;
      startTime = performance.now();
      if (!animationId) render();
    };
    img.onerror = () => alert('This image could not be opened. Try another file.');
    img.src = imageUrl;
  }

  imageInput.addEventListener('change', e => loadFile(e.target.files[0]));
  ['dragenter','dragover'].forEach(type => canvasWrap.addEventListener(type, e => {
    e.preventDefault(); canvasWrap.classList.add('dragging');
  }));
  ['dragleave','drop'].forEach(type => canvasWrap.addEventListener(type, e => {
    e.preventDefault(); canvasWrap.classList.remove('dragging');
  }));
  canvasWrap.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));
  canvasWrap.addEventListener('pointermove', e => {
    const rect = canvasWrap.getBoundingClientRect();
    pointer = {x:e.clientX-rect.left,y:e.clientY-rect.top,active:true};
  });
  canvasWrap.addEventListener('pointerleave', () => pointer.active=false);

  document.querySelectorAll('.palette').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.palette').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active'); currentPalette = btn.dataset.palette;
  }));
  density.addEventListener('input', () => document.getElementById('densityValue').textContent = `${density.value} px`);
  contrast.addEventListener('input', () => document.getElementById('contrastValue').textContent = `${Number(contrast.value).toFixed(1)}×`);

  downloadBtn.addEventListener('click', () => {
    if (!image) return;
    const a = document.createElement('a');
    a.download = 'prismtype-portrait.png';
    a.href = canvas.toDataURL('image/png'); a.click();
  });

  recordBtn.addEventListener('click', async () => {
    if (!image || !canvas.captureStream || !window.MediaRecorder) {
      alert('Video recording is not supported in this browser. Try a recent version of Chrome or Edge.'); return;
    }
    if (recorder && recorder.state === 'recording') return;
    try {
      chunks = [];
      const stream = canvas.captureStream(30);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      recorder = new MediaRecorder(stream, {mimeType:mime});
      recorder.ondataavailable = e => { if(e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks,{type:'video/webm'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href=url; a.download='prismtype-animation.webm'; a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1500);
        recordBtn.innerHTML = '<span class="record-dot"></span> Record 6-second video';
      };
      recorder.start();
      recordBtn.textContent = '● Recording…';
      setTimeout(() => { if(recorder && recorder.state==='recording') recorder.stop(); }, 6000);
    } catch(err) { alert('Could not start recording in this browser.'); }
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    density.value=10; contrast.value=1.2;
    document.getElementById('densityValue').textContent='10 px';
    document.getElementById('contrastValue').textContent='1.2×';
    motionToggle.checked=true; cursorToggle.checked=true; glowToggle.checked=true;
    currentPalette='original';
    document.querySelectorAll('.palette').forEach(b=>b.classList.toggle('active',b.dataset.palette==='original'));
  });
  document.getElementById('fullscreenBtn').addEventListener('click', () => {
    if (canvasWrap.requestFullscreen) canvasWrap.requestFullscreen();
  });
  drawPlaceholder();
  // Keep the animation loop ready; it starts drawing after an image is loaded.
  render();
})();