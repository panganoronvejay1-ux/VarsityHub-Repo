/**
 * VarsityHub - Downloadable Student-Athlete ID Card & Offline QR Code Encoder (athlete-id-card.js)
 * Zero external dependencies, 100% offline & file:// compatible.
 * Renders Front (Photo, ID Number, School Name, Category & Division) and Back (Scannable ISO QR Code).
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  // =========================================================================
  // 1. PURE-JS ISO/IEC 18004 QR CODE ENCODER (Byte Mode, ECC Level L, V1-V6)
  // =========================================================================
  const GF_EXP = new Array(512);
  const GF_LOG = new Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(dataBytes, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const res = dataBytes.concat(new Array(ecCount).fill(0));
    for (let i = 0; i < dataBytes.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(dataBytes.length);
  }

  // Version specs for ECC Level L (single block versions 1-5, 2-block V6)
  const QR_VERSIONS = [
    { ver: 1, size: 21, totalCodewords: 26, dataCodewords: 19, ecPerBlock: 7, blocks: 1, align: [] },
    { ver: 2, size: 25, totalCodewords: 44, dataCodewords: 34, ecPerBlock: 10, blocks: 1, align: [6, 18] },
    { ver: 3, size: 29, totalCodewords: 70, dataCodewords: 55, ecPerBlock: 15, blocks: 1, align: [6, 22] },
    { ver: 4, size: 33, totalCodewords: 100, dataCodewords: 80, ecPerBlock: 20, blocks: 1, align: [6, 26] },
    { ver: 5, size: 37, totalCodewords: 134, dataCodewords: 108, ecPerBlock: 26, blocks: 1, align: [6, 30] },
    { ver: 6, size: 41, totalCodewords: 172, dataCodewords: 136, ecPerBlock: 18, blocks: 2, align: [6, 34] }
  ];

  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6)); out.push(0x80 | (c & 0x3f)); }
      else { out.push(0xe0 | (c >> 12)); out.push(0x80 | ((c >> 6) & 0x3f)); out.push(0x80 | (c & 0x3f)); }
    }
    return out;
  }

  function encodeDataBits(bytes, spec) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8); // Char count (valid for V1-V9)
    bytes.forEach(b => pushBits(b, 8));

    const maxBits = spec.dataCodewords * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      codewords.push(b);
    }
    const pads = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < spec.dataCodewords) {
      codewords.push(pads[pIdx % 2]);
      pIdx++;
    }

    if (spec.blocks === 1) {
      return codewords.concat(rsCompute(codewords, spec.ecPerBlock));
    }
    const perBlock = Math.floor(spec.dataCodewords / spec.blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = codewords.slice(b * perBlock, (b + 1) * perBlock);
      dataBlocks.push(slice);
      ecBlocks.push(rsCompute(slice, spec.ecPerBlock));
    }
    const interleaved = [];
    for (let i = 0; i < perBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) interleaved.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) interleaved.push(ecBlocks[b][i]);
    }
    return interleaved;
  }

  function buildBaseMatrix(spec) {
    const n = spec.size;
    const mat = Array.from({ length: n }, () => new Array(n).fill(null));
    const fixed = Array.from({ length: n }, () => new Array(n).fill(false));

    const setMod = (r, c, val) => {
      if (r >= 0 && r < n && c >= 0 && c < n) {
        mat[r][c] = val ? 1 : 0;
        fixed[r][c] = true;
      }
    };

    const drawFinder = (top, left) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = top + r;
          const cc = left + c;
          if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setMod(rr, cc, inOuter && (onBorder || inCore));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    // Alignment pattern
    if (spec.align.length >= 2) {
      const positions = spec.align;
      for (let i = 0; i < positions.length; i++) {
        for (let j = 0; j < positions.length; j++) {
          const cr = positions[i];
          const cc = positions[j];
          if ((cr < 9 && cc < 9) || (cr < 9 && cc > n - 10) || (cr > n - 10 && cc < 9)) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
              setMod(cr + dr, cc + dc, dark);
            }
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      if (!fixed[6][i]) setMod(6, i, i % 2 === 0);
      if (!fixed[i][6]) setMod(i, 6, i % 2 === 0);
    }

    // Dark module & reserve format info
    setMod(n - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        if (!fixed[8][i]) fixed[8][i] = true;
        if (!fixed[i][8]) fixed[i][8] = true;
      }
    }
    for (let i = 0; i < 8; i++) {
      if (!fixed[8][n - 1 - i]) fixed[8][n - 1 - i] = true;
      if (!fixed[n - 1 - i][8]) fixed[n - 1 - i][8] = true;
    }

    return { mat: mat, fixed: fixed };
  }

  function placeData(mat, fixed, allBytes) {
    const n = mat.length;
    const totalBits = allBytes.length * 8;
    let bitIdx = 0;
    let dirUp = true;

    for (let col = n - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < n; step++) {
        const r = dirUp ? (n - 1 - step) : step;
        for (let offset = 0; offset < 2; offset++) {
          const c = col - offset;
          if (!fixed[r][c]) {
            let bit = 0;
            if (bitIdx < totalBits) {
              const byteVal = allBytes[bitIdx >> 3];
              bit = (byteVal >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            mat[r][c] = bit;
          }
        }
      }
      dirUp = !dirUp;
    }
  }

  const FORMAT_BITS_L = [
    0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976
  ];

  function applyMaskAndFormat(baseMat, fixed, maskId) {
    const n = baseMat.length;
    const mat = baseMat.map(row => row.slice());
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!fixed[r][c]) {
          let flip = false;
          if (maskId === 0) flip = (r + c) % 2 === 0;
          else if (maskId === 1) flip = r % 2 === 0;
          else if (maskId === 2) flip = c % 3 === 0;
          else if (maskId === 3) flip = (r + c) % 3 === 0;
          else if (maskId === 4) flip = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
          else if (maskId === 5) flip = ((r * c) % 2) + ((r * c) % 3) === 0;
          else if (maskId === 6) flip = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
          else if (maskId === 7) flip = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
          if (flip) mat[r][c] ^= 1;
        }
      }
    }

    const fmt = FORMAT_BITS_L[maskId];
    for (let i = 0; i <= 5; i++) {
      mat[8][i] = (fmt >> (14 - i)) & 1;
      mat[n - 1 - i][8] = (fmt >> i) & 1;
    }
    mat[8][7] = (fmt >> 8) & 1;
    mat[8][8] = (fmt >> 7) & 1;
    mat[7][8] = (fmt >> 6) & 1;
    mat[n - 7][8] = (fmt >> 6) & 1;
    for (let i = 0; i <= 7; i++) {
      if (i < 6) mat[5 - i][8] = (fmt >> i) & 1;
      mat[8][n - 8 + i] = (fmt >> (7 - i)) & 1;
    }
    return mat;
  }

  function scoreMatrix(mat) {
    const n = mat.length;
    let penalty = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    return penalty;
  }

  function generateQrMatrix(text) {
    const bytes = utf8Bytes(String(text || 'VH'));
    const spec = QR_VERSIONS.find(v => (bytes.length + 2) <= v.dataCodewords) || QR_VERSIONS[QR_VERSIONS.length - 1];
    const trimmed = bytes.slice(0, Math.max(1, spec.dataCodewords - 2));
    const allBytes = encodeDataBits(trimmed, spec);
    const base = buildBaseMatrix(spec);
    placeData(base.mat, base.fixed, allBytes);

    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const candidate = applyMaskAndFormat(base.mat, base.fixed, m);
      const sc = scoreMatrix(candidate);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = candidate;
      }
    }
    return bestMat;
  }

  function renderQrSvg(text, sizePx) {
    const mat = generateQrMatrix(text);
    const n = mat.length;
    const quiet = 2;
    const total = n + quiet * 2;
    const dim = sizePx || 160;
    let rects = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#0F172A"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 ${total} ${total}" width="${dim}" height="${dim}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Athlete ID Verification QR Code"><rect width="${total}" height="${total}" fill="#FFFFFF"/>${rects}</svg>`;
  }

  // =========================================================================
  // 2. ID CARD DATA BUILDER & CANVAS DOWNLOADER
  // =========================================================================
  function resolveDivisionLabel(explicitDiv, explicitGender, category) {
    const clean = (raw) => {
      const s = String(raw || '').trim();
      if (!s) return '';
      const low = s.toLowerCase();
      if (low === 'all' || low === 'varsity') return '';
      const hasM = /\bmen'?s?\b/i.test(low) || low === 'male';
      const hasW = /\bwomen'?s?\b/i.test(low) || low === 'female';
      if (hasM && !hasW) return "Men's";
      if (hasW && !hasM) return "Women's";
      if (hasM && hasW) return '';
      if (low.includes('co-ed') || low.includes('coed')) return 'Co-Ed';
      return s;
    };
    const fromDiv = clean(explicitDiv);
    if (fromDiv) return fromDiv;
    const fromGender = clean(explicitGender);
    if (fromGender) return fromGender;
    const catRaw = category ? (category.genderDivision || category.gender || '') : '';
    const fromCat = clean(catRaw);
    if (fromCat) return fromCat;
    return catRaw || 'Varsity';
  }

  function inferLegacyAthleteDivision(athlete, category) {
    if (!athlete) return '';
    // 1. Check coach messages or schedule deliveries sent specifically to this athlete
    try {
      const delivs = JSON.parse(window.localStorage.getItem('vh.v1.schedule_deliveries') || '[]');
      const scheds = JSON.parse(window.localStorage.getItem('vh.v1.schedules') || '[]');
      const athDelivs = delivs.filter(d => d.athleteId === athlete.id);
      for (let i = 0; i < athDelivs.length; i++) {
        const s = scheds.find(x => x.id === athDelivs[i].scheduleId);
        if (s && s.divisionId && /\bmen'?s?\b/i.test(s.divisionId) && !/\bwomen'?s?\b/i.test(s.divisionId)) return "Men's";
        if (s && s.divisionId && /\bwomen'?s?\b/i.test(s.divisionId) && !/\bmen'?s?\b/i.test(s.divisionId)) return "Women's";
      }
      const msgs = JSON.parse(window.localStorage.getItem('vh.v1.coach_messages') || '[]').filter(m => m.athleteId === athlete.id);
      if (msgs.length > 0 && window.VH.rbac) {
        const asg = window.VH.rbac.getCoachAssignments(msgs[0].coachId).find(a => a.categoryId === athlete.categoryId);
        if (asg && asg.divisionId && asg.divisionId !== 'All') return asg.divisionId;
      }
    } catch (e) {}

    // 2. Check if active coaches for this sport cover a single dedicated division (e.g., Basketball Men's coach only)
    if (window.VH.records && window.VH.records.coaches && athlete.categoryId) {
      const coaches = window.VH.records.coaches.list(c => c.categoryId === athlete.categoryId && c.active !== false);
      const uniqueDivs = Array.from(new Set(coaches.map(c => c.division || c.genderDivision || '').filter(d => d && !/men'?s?\s*&/i.test(d) && !/co-?ed/i.test(d))));
      if (uniqueDivs.length === 1) return uniqueDivs[0];
    }

    // 3. Fallback for combined Men's & Women's categories when custom record predates division field
    const catRaw = category ? (category.genderDivision || category.gender || '') : '';
    if (/\bmen'?s?\b/i.test(catRaw) && /\bwomen'?s?\b/i.test(catRaw)) {
      return "Men's";
    }
    return '';
  }

  function buildIdData(athlete) {
    const site = (window.VH.records && window.VH.records.site && typeof window.VH.records.site.get === 'function')
      ? window.VH.records.site.get()
      : { universityName: 'Apex State University', season: '2026-2027 Season' };
    const category = (window.VH.records && window.VH.records.categories && athlete.categoryId)
      ? (window.VH.records.categories.get(athlete.categoryId) || { name: athlete.categoryId, genderDivision: 'Varsity', teamName: 'Apex Varsity' })
      : { name: 'Varsity Athletics', genderDivision: 'Varsity', teamName: 'Apex Varsity' };
    const today = new Date().toISOString().split('T')[0];
    const clr = (window.VH.services && window.VH.services.clearance)
      ? window.VH.services.clearance.getClearance(athlete, today)
      : { isCleared: athlete.clearanceState === 'Cleared', status: athlete.clearanceState || 'Unverified' };
    const dateValid = (window.VH.clearanceRequests && typeof window.VH.clearanceRequests.isClearanceValid === 'function')
      ? window.VH.clearanceRequests.isClearanceValid(athlete, today)
      : clr.isCleared;
    const isCleared = Boolean(clr.isCleared && dateValid);

    const idNumber = String(athlete.studentId || athlete.id || 'ATH-0001').toUpperCase();
    const fullName = ((athlete.firstName || '') + ' ' + (athlete.lastName || '')).trim();
    const schoolName = site.universityName || 'Apex State University';
    const categoryName = category.name || 'Varsity';
    let divisionName = resolveDivisionLabel(athlete.division || athlete.divisionId, athlete.gender, category);
    if (!athlete.division && !athlete.divisionId && !athlete.gender && (/men'?s?\s*&/i.test(divisionName) || /co-?ed/i.test(divisionName))) {
      const inferred = inferLegacyAthleteDivision(athlete, category);
      if (inferred) divisionName = inferred;
    }
    const validUntil = athlete.clearanceValidUntil || athlete.validUntil || 'Pending';
    const qrPayload = `VH-ID|${idNumber}|${fullName}|${schoolName}|${categoryName}|${divisionName}|${isCleared ? 'CLEARED' : 'HOLD'}`;

    return {
      athleteId: athlete.id,
      idNumber: idNumber,
      fullName: fullName,
      schoolName: schoolName,
      season: site.season || '2026-2027 Season',
      categoryName: categoryName,
      divisionName: divisionName,
      teamName: category.teamName || 'Apex Varsity',
      jerseyNo: athlete.jerseyNo !== undefined ? String(athlete.jerseyNo) : '00',
      position: athlete.position || 'Student-Athlete',
      photo: athlete.photo || '',
      initials: ((athlete.firstName || 'V')[0] + (athlete.lastName || 'H')[0]).toUpperCase(),
      isCleared: isCleared,
      clearanceLabel: isCleared ? 'CLEARED TO PLAY' : 'CLEARANCE HOLD',
      validUntil: validUntil,
      qrPayload: qrPayload
    };
  }

  function drawFrontToCanvas(canvas, info, callback) {
    const W = 680;
    const H = 430;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return callback();

    // Base card
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

    // Top Dark Green Header Band
    ctx.fillStyle = '#14532D';
    ctx.fillRect(0, 0, W, 96);

    ctx.fillStyle = '#86EFAC';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('OFFICIAL STUDENT-ATHLETE CREDENTIAL', 28, 32);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(info.schoolName.toUpperCase(), 28, 64);

    ctx.fillStyle = '#D4F9E0';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(info.season.toUpperCase(), W - 28, 62);
    ctx.textAlign = 'left';

    // Photo Box
    const px = 28;
    const py = 122;
    const pw = 160;
    const ph = 196;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    const drawDetailsAndFinish = () => {
      const dx = 212;
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.fillText('STUDENT-ATHLETE', dx, 138);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(info.fullName.toUpperCase(), dx, 170);

      ctx.fillStyle = '#14532D';
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillText(`#${info.jerseyNo}  •  ${info.position.toUpperCase()}`, dx, 196);

      // Metadata grid
      const drawField = (label, val, x, y) => {
        ctx.fillStyle = '#64748B';
        ctx.font = 'bold 10px Arial, sans-serif';
        ctx.fillText(label, x, y);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 15px Arial, sans-serif';
        ctx.fillText(val, x, y + 20);
      };

      drawField('ID NUMBER', info.idNumber, dx, 234);
      drawField('CATEGORY', info.categoryName, dx + 220, 234);
      drawField('DIVISION', info.divisionName, dx, 290);
      drawField('TEAM', info.teamName, dx + 220, 290);

      // Bottom Footer Strip
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(2, H - 56, W - 4, 54);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, H - 56);
      ctx.lineTo(W, H - 56);
      ctx.stroke();

      ctx.fillStyle = info.isCleared ? '#14532D' : '#B91C1C';
      ctx.fillRect(28, H - 40, 176, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.fillText(info.clearanceLabel, 42, H - 23);

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 11px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('FRONT SIDE  •  VARSITYHUB', W - 28, H - 23);
      ctx.textAlign = 'left';

      callback();
    };

    const drawInitials = () => {
      ctx.fillStyle = '#14532D';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 48px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(info.initials, px + pw / 2, py + ph / 2 + 16);
      ctx.textAlign = 'left';
      drawDetailsAndFinish();
    };

    if (info.photo) {
      const img = new Image();
      if (!info.photo.startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const scale = Math.max(pw / img.width, ph / img.height);
          const sw = pw / scale;
          const sh = ph / scale;
          const sx = (img.width - sw) / 2;
          const sy = (img.height - sh) / 2;
          ctx.drawImage(img, sx, sy, sw, sh, px, py, pw, ph);
          drawDetailsAndFinish();
        } catch (e) {
          drawInitials();
        }
      };
      img.onerror = drawInitials;
      img.src = info.photo;
    } else {
      drawInitials();
    }
  }

  function drawBackToCanvas(canvas, info) {
    const W = 680;
    const H = 430;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

    // Top Dark Strip
    ctx.fillStyle = '#14532D';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText(info.schoolName.toUpperCase() + '  •  VERIFICATION PASS', 28, 40);

    // QR Code on left
    const mat = generateQrMatrix(info.qrPayload);
    const n = mat.length;
    const qrArea = 216;
    const modPx = Math.floor(qrArea / (n + 4));
    const totalPx = modPx * (n + 4);
    const qx = 36;
    const qy = 96;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qx, qy, totalPx, totalPx);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.strokeRect(qx, qy, totalPx, totalPx);

    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c] === 1) {
          ctx.fillRect(qx + (c + 2) * modPx, qy + (r + 2) * modPx, modPx, modPx);
        }
      }
    }

    // Back side details on right
    const rx = 286;
    ctx.fillStyle = '#14532D';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('SCAN QR TO VERIFY CREDENTIAL', rx, 114);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(info.fullName.toUpperCase(), rx, 146);

    ctx.fillStyle = '#475569';
    ctx.font = '13px Arial, sans-serif';
    ctx.fillText(`ID Number: ${info.idNumber}`, rx, 180);
    ctx.fillText(`Category: ${info.categoryName}`, rx, 204);
    ctx.fillText(`Division: ${info.divisionName}`, rx, 228);
    ctx.fillText(`Valid Until: ${info.validUntil}`, rx, 252);

    // Signature rule
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(rx, 316);
    ctx.lineTo(W - 36, 316);
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillText('ATHLETIC DIRECTOR / REGISTRAR SIGNATURE', rx, 334);

    // Footer
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(2, H - 52, W - 4, 50);
    ctx.fillStyle = '#475569';
    ctx.font = '11px Arial, sans-serif';
    ctx.fillText('Property of ' + info.schoolName + ' Athletics. Present at official varsity venues.', 28, H - 22);
  }

  function triggerCanvasDownload(canvas, filename) {
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    } catch (e) {
      return false;
    }
  }

  function buildCoachIdData(coachIdOrUserId) {
    const site = (window.VH.records && window.VH.records.site && typeof window.VH.records.site.get === 'function')
      ? window.VH.records.site.get()
      : { universityName: 'Apex State University', season: '2026-2027 Season' };
    const coachesRepo = window.VH.records && window.VH.records.coaches ? window.VH.records.coaches : null;
    const rbacUser = window.VH.rbac && typeof window.VH.rbac.getUserById === 'function'
      ? (window.VH.rbac.getUserById(coachIdOrUserId) || window.VH.rbac.getUsers(u => u.coachRecordId === coachIdOrUserId)[0] || null)
      : null;
    const coachRec = coachesRepo
      ? (coachesRepo.get(coachIdOrUserId) || (rbacUser && rbacUser.coachRecordId ? coachesRepo.get(rbacUser.coachRecordId) : null) || coachesRepo.list().find(c => rbacUser && c.email && c.email.toLowerCase() === rbacUser.email.toLowerCase()) || null)
      : null;

    const fullName = (coachRec && coachRec.name) || (rbacUser && rbacUser.name) || 'Coaching Staff';
    const coachAssignments = (window.VH.rbac && rbacUser) ? window.VH.rbac.getCoachAssignments(rbacUser.id) : [];
    const catId = (coachRec && coachRec.categoryId) || (coachAssignments[0] || {}).categoryId || null;
    const category = (window.VH.records && window.VH.records.categories && catId)
      ? (window.VH.records.categories.get(catId) || { name: catId, genderDivision: 'Varsity', teamName: 'Apex Varsity' })
      : { name: 'Varsity Athletics', genderDivision: 'Varsity', teamName: 'Apex Varsity' };

    const rawId = (coachRec && coachRec.id) || (rbacUser && rbacUser.id) || coachIdOrUserId || 'COACH-01';
    const idNumber = String(rawId).toUpperCase();
    const schoolName = site.universityName || 'Apex State University';
    const categoryName = category.name || 'Varsity';
    const explicitCoachDiv = (coachRec && (coachRec.division || coachRec.genderDivision)) || (coachAssignments[0] && coachAssignments[0].divisionId);
    const divisionName = resolveDivisionLabel(explicitCoachDiv, '', category);
    const rankTitle = (coachRec && coachRec.title) || (rbacUser && rbacUser.coachRank === 'assistant' ? 'Assistant Coach' : 'Head Coach');
    const isActive = rbacUser ? rbacUser.status === 'active' : (coachRec ? coachRec.active !== false : true);
    const nameParts = fullName.replace(/^Coach\s+/i, '').trim().split(/\s+/);
    const initials = ((nameParts[0] || 'C')[0] + (nameParts[nameParts.length - 1] || 'H')[0]).toUpperCase();
    const qrPayload = `VH-COACH-ID|${idNumber}|${fullName}|${schoolName}|${categoryName}|${divisionName}|${isActive ? 'ACTIVE' : 'INACTIVE'}`;

    return {
      targetType: 'coach',
      entityId: rawId,
      idNumber: idNumber,
      fullName: fullName,
      schoolName: schoolName,
      season: site.season || '2026-2027 Season',
      categoryName: categoryName,
      divisionName: divisionName,
      teamName: category.teamName || 'Apex Varsity',
      jerseyNo: 'STAFF',
      position: rankTitle,
      photo: (coachRec && coachRec.photo) || '',
      initials: initials,
      isCleared: isActive,
      clearanceLabel: isActive ? 'ACTIVE COACHING STAFF' : 'INACTIVE ACCOUNT',
      validUntil: site.season || '2026-2027 Season',
      credentialHeading: 'OFFICIAL COACHING STAFF ID',
      roleLabel: 'COACHING STAFF',
      qrPayload: qrPayload
    };
  }

  function resolveEntityCredential(targetType, targetId) {
    if (targetType === 'coach') return buildCoachIdData(targetId);
    const ath = window.VH.records && window.VH.records.athletes ? window.VH.records.athletes.get(targetId) : null;
    if (!ath) return null;
    const data = buildIdData(ath);
    data.targetType = 'athlete';
    data.credentialHeading = 'OFFICIAL STUDENT-ATHLETE ID';
    data.roleLabel = 'STUDENT-ATHLETE';
    return data;
  }

  function downloadIdSide(entityId, side, targetType) {
    const info = resolveEntityCredential(targetType || 'athlete', entityId);
    if (!info) return;
    const slug = info.idNumber.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    if (side === 'back') {
      const c = document.createElement('canvas');
      drawBackToCanvas(c, info);
      triggerCanvasDownload(c, `varsityhub-id-${slug}-back-qr.png`);
      return;
    }

    if (side === 'front') {
      const c = document.createElement('canvas');
      drawFrontToCanvas(c, info, () => {
        if (!triggerCanvasDownload(c, `varsityhub-id-${slug}-front.png`)) {
          // Retry without cross-origin photo if tainted
          const safeInfo = Object.assign({}, info, { photo: '' });
          drawFrontToCanvas(c, safeInfo, () => triggerCanvasDownload(c, `varsityhub-id-${slug}-front.png`));
        }
      });
      return;
    }

    // Combined Front + Back
    const frontC = document.createElement('canvas');
    const backC = document.createElement('canvas');
    drawBackToCanvas(backC, info);
    drawFrontToCanvas(frontC, info, () => {
      const comb = document.createElement('canvas');
      comb.width = 680;
      comb.height = 884;
      const ctx = comb.getContext('2d');
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, comb.width, comb.height);
      ctx.drawImage(frontC, 0, 0);
      ctx.drawImage(backC, 0, 454);
      if (!triggerCanvasDownload(comb, `varsityhub-id-${slug}-full.png`)) {
        const safeInfo = Object.assign({}, info, { photo: '' });
        drawFrontToCanvas(frontC, safeInfo, () => {
          ctx.drawImage(frontC, 0, 0);
          triggerCanvasDownload(comb, `varsityhub-id-${slug}-full.png`);
        });
      }
    });
  }

  function printIdCard(entityId, targetType) {
    const info = resolveEntityCredential(targetType || 'athlete', entityId);
    if (!info || typeof window.open !== 'function') return;
    const esc = window.VH.utils.escapeHTML;
    const qrSvg = renderQrSvg(info.qrPayload, 168);
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) {
      if (typeof window.print === 'function') window.print();
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html><head><title>${esc(info.fullName)} — VarsityHub ID</title>
      <style>
        body { font-family: Inter, Arial, sans-serif; background:#F8FAFC; margin:0; padding:24px; color:#0F172A; }
        .sheet { max-width:680px; margin:0 auto; display:flex; flex-direction:column; gap:24px; }
        .id-card { background:#FFFFFF; border:2px solid #14532D; }
        .id-head { background:#14532D; color:#FFFFFF; padding:18px 24px; display:flex; justify-content:space-between; align-items:flex-end; }
        .id-body { padding:22px 24px; display:flex; gap:20px; align-items:flex-start; }
        .id-photo { width:136px; height:168px; border:1px solid #CBD5E1; object-fit:cover; background:#14532D; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:36px; font-weight:800; flex-shrink:0; }
        .grid { display:grid; grid-template-columns:1fr 1fr; gap:12px 20px; margin-top:14px; font-size:13px; }
        .lbl { font-size:10px; font-weight:800; color:#64748B; text-transform:uppercase; }
        .val { font-weight:700; color:#0F172A; margin-top:2px; }
        @media print { .no-print { display:none; } body { background:#FFFFFF; padding:0; } }
      </style></head>
      <body>
        <div class="sheet">
          <div class="no-print" style="display:flex; justify-content:space-between; align-items:center;">
            <strong>Print Preview — ${esc(info.credentialHeading)}</strong>
            <button onclick="window.print()" style="padding:10px 20px; background:#14532D; color:#FFFFFF; border:none; border-radius:3px; font-weight:700; cursor:pointer;">Print / Save PDF</button>
          </div>
          <div class="id-card">
            <div class="id-head">
              <div><div style="font-size:10px; color:#86EFAC; font-weight:800;">${esc(info.credentialHeading)}</div><div style="font-size:20px; font-weight:700;">${esc(info.schoolName.toUpperCase())}</div></div>
              <div style="font-size:11px; color:#D4F9E0;">${esc(info.season)}</div>
            </div>
            <div class="id-body">
              ${info.photo ? `<img class="id-photo" src="${esc(info.photo)}" alt="${esc(info.fullName)}">` : `<div class="id-photo">${esc(info.initials)}</div>`}
              <div style="flex:1;">
                <div class="lbl">${esc(info.roleLabel)}</div>
                <div style="font-size:22px; font-weight:800; margin-top:2px;">${esc(info.fullName.toUpperCase())}</div>
                <div style="font-size:12px; color:#14532D; font-weight:700;">${esc(info.jerseyNo)} • ${esc(info.position.toUpperCase())}</div>
                <div class="grid">
                  <div><div class="lbl">ID NUMBER</div><div class="val">${esc(info.idNumber)}</div></div>
                  <div><div class="lbl">CATEGORY</div><div class="val">${esc(info.categoryName)}</div></div>
                  <div><div class="lbl">DIVISION</div><div class="val">${esc(info.divisionName)}</div></div>
                  <div><div class="lbl">STATUS</div><div class="val">${esc(info.clearanceLabel)}</div></div>
                </div>
              </div>
            </div>
          </div>
          <div class="id-card">
            <div class="id-head"><div><strong>${esc(info.schoolName.toUpperCase())} • VERIFICATION PASS</strong></div><div style="font-size:11px;">BACK SIDE</div></div>
            <div class="id-body" style="align-items:center;">
              <div style="border:1px solid #CBD5E1; padding:6px; background:#FFFFFF;">${qrSvg}</div>
              <div style="flex:1; font-size:13px; line-height:1.7;">
                <div class="lbl" style="color:#14532D;">SCAN QR TO VERIFY CREDENTIAL</div>
                <div style="font-size:17px; font-weight:800; margin:4px 0 8px 0;">${esc(info.fullName.toUpperCase())}</div>
                <div><strong>ID Number:</strong> ${esc(info.idNumber)}</div>
                <div><strong>Category:</strong> ${esc(info.categoryName)}</div>
                <div><strong>Division:</strong> ${esc(info.divisionName)}</div>
                <div><strong>Valid Until:</strong> ${esc(info.validUntil)}</div>
              </div>
            </div>
          </div>
        </div>
      </body></html>
    `);
    win.document.close();
  }

  function openCredentialModal(targetType, entityId) {
    const info = resolveEntityCredential(targetType, entityId);
    if (!info) return;
    const esc = window.VH.utils.escapeHTML;
    const qrSvg = renderQrSvg(info.qrPayload, 148);
    const modalTitle = targetType === 'coach' ? 'Downloadable Coaching Staff ID' : 'Downloadable Student-Athlete ID';

    const existing = document.getElementById('vh-ap-id-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'vh-ap-id-modal';
    modal.className = 'vh-anim-modal-backdrop';
    modal.innerHTML = `
      <div class="vh-anim-modal-card" style="max-width:780px; max-height:92vh; overflow-y:auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:14px; margin-bottom:18px; border-bottom:1px solid #E2E8F0;">
          <div>
            <span class="vh-pill-tag" style="background:#F0FDF4; color:#14532D;">OFFICIAL CREDENTIAL</span>
            <h3 style="font-size:1.25rem; font-weight:700; color:#0F172A; margin:6px 0 0 0;">${modalTitle}</h3>
          </div>
          <button type="button" class="vh-cat-modal-close" id="ap-id-close" aria-label="Close ID modal">✕</button>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:18px;">
          <!-- FRONT OF ID -->
          <div style="border:2px solid #14532D; background:#FFFFFF;">
            <div style="background:#14532D; color:#FFFFFF; padding:14px 16px; display:flex; justify-content:space-between; align-items:flex-end;">
              <div>
                <div style="font-size:9px; font-weight:800; color:#86EFAC; letter-spacing:0.08em;">${esc(info.credentialHeading)}</div>
                <div style="font-size:15px; font-weight:700; margin-top:2px;">${esc(info.schoolName.toUpperCase())}</div>
              </div>
              <span style="font-size:10px; color:#D4F9E0; font-weight:700;">FRONT</span>
            </div>
            <div style="padding:16px; display:flex; gap:14px; align-items:flex-start;">
              ${info.photo ? `
                <img src="${esc(info.photo)}" alt="${esc(info.fullName)}" style="width:92px; height:112px; object-fit:cover; border:1px solid #CBD5E1; flex-shrink:0;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                <div style="width:92px; height:112px; background:#14532D; color:#FFFFFF; display:none; align-items:center; justify-content:center; font-size:26px; font-weight:800; flex-shrink:0;">${esc(info.initials)}</div>
              ` : `
                <div style="width:92px; height:112px; background:#14532D; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:800; flex-shrink:0;">${esc(info.initials)}</div>
              `}
              <div style="min-width:0; flex:1;">
                <div style="font-size:15px; font-weight:800; color:#0F172A; line-height:1.2;">${esc(info.fullName.toUpperCase())}</div>
                <div style="font-size:11px; font-weight:700; color:#14532D; margin-top:3px;">${esc(info.jerseyNo)} • ${esc(info.position)}</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:12px; font-size:11px;">
                  <div>
                    <div style="font-size:9px; font-weight:800; color:#64748B;">ID NUMBER</div>
                    <div style="font-weight:700; color:#0F172A;">${esc(info.idNumber)}</div>
                  </div>
                  <div>
                    <div style="font-size:9px; font-weight:800; color:#64748B;">CATEGORY</div>
                    <div style="font-weight:700; color:#0F172A;">${esc(info.categoryName)}</div>
                  </div>
                  <div>
                    <div style="font-size:9px; font-weight:800; color:#64748B;">DIVISION</div>
                    <div style="font-weight:700; color:#0F172A;">${esc(info.divisionName)}</div>
                  </div>
                  <div>
                    <div style="font-size:9px; font-weight:800; color:#64748B;">SCHOOL</div>
                    <div style="font-weight:700; color:#0F172A;">${esc(info.schoolName)}</div>
                  </div>
                </div>
              </div>
            </div>
            <div style="padding:8px 16px; background:#F8FAFC; border-top:1px solid #E2E8F0; display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:10px; font-weight:800; padding:3px 8px; background:${info.isCleared ? '#14532D' : '#B91C1C'}; color:#FFFFFF;">${esc(info.clearanceLabel)}</span>
              <span style="font-size:10px; color:#64748B; font-weight:700;">${esc(info.season)}</span>
            </div>
          </div>

          <!-- BACK OF ID (WITH QR CODE) -->
          <div style="border:2px solid #14532D; background:#FFFFFF; display:flex; flex-direction:column; justify-content:space-between;">
            <div style="background:#14532D; color:#FFFFFF; padding:14px 16px; display:flex; justify-content:space-between; align-items:flex-end;">
              <div>
                <div style="font-size:9px; font-weight:800; color:#86EFAC; letter-spacing:0.08em;">SCAN TO VERIFY</div>
                <div style="font-size:15px; font-weight:700; margin-top:2px;">ATHLETIC PASS QR</div>
              </div>
              <span style="font-size:10px; color:#D4F9E0; font-weight:700;">BACK</span>
            </div>
            <div style="padding:16px; display:flex; gap:14px; align-items:center;">
              <div id="vh-ap-id-qr" style="border:1px solid #CBD5E1; padding:4px; background:#FFFFFF; flex-shrink:0;">
                ${qrSvg}
              </div>
              <div style="font-size:11px; color:#334155; line-height:1.55; min-width:0;">
                <div style="font-weight:800; color:#0F172A; font-size:12px;">${esc(info.fullName)}</div>
                <div><strong>ID:</strong> ${esc(info.idNumber)}</div>
                <div><strong>School:</strong> ${esc(info.schoolName)}</div>
                <div><strong>Category:</strong> ${esc(info.categoryName)}</div>
                <div><strong>Division:</strong> ${esc(info.divisionName)}</div>
                <div><strong>Valid Until:</strong> ${esc(info.validUntil)}</div>
              </div>
            </div>
            <div style="padding:8px 16px; background:#F8FAFC; border-top:1px solid #E2E8F0; font-size:10px; color:#64748B;">
              Authorized by ${esc(info.schoolName)} Athletics. Non-transferable.
            </div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-top:20px; padding-top:16px; border-top:1px solid #E2E8F0;">
          <div style="font-size:11px; font-weight:600; color:#64748B;">
            Assigned by Admin: <strong style="color:#0F172A;">${esc(info.categoryName)} (${esc(info.divisionName)})</strong>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap;">
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px;" onclick="window.VH.athleteIdCard.downloadIdSide('${esc(entityId)}','front','${esc(targetType)}')">Download Front (PNG)</button>
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px;" onclick="window.VH.athleteIdCard.downloadIdSide('${esc(entityId)}','back','${esc(targetType)}')">Download Back / QR (PNG)</button>
            <button type="button" class="vh-pill-btn" style="font-size:12px; background:#14532D; border-color:#14532D;" onclick="window.VH.athleteIdCard.downloadIdSide('${esc(entityId)}','full','${esc(targetType)}')">Download Full ID (PNG)</button>
            <button type="button" class="vh-pill-btn vh-pill-btn--outline" style="font-size:12px;" onclick="window.VH.athleteIdCard.printIdCard('${esc(entityId)}','${esc(targetType)}')">Print / PDF</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('ap-id-close').onclick = () => modal.remove();
  }

  function setAthleteDivisionAndRefresh(athleteId, nextDivision) {
    if (!window.VH.records || !window.VH.records.athletes) return;
    const nextGender = nextDivision === "Women's" ? 'Female' : (nextDivision === "Men's" ? 'Male' : '');
    const updated = window.VH.records.athletes.update(athleteId, { division: nextDivision, gender: nextGender });
    if (updated && window.VH.athlete && typeof window.VH.athlete.renderDashboard === 'function') {
      const mount = document.getElementById('athlete-app-root');
      if (mount) window.VH.athlete.renderDashboard(updated, mount);
    }
    openCredentialModal('athlete', athleteId);
  }

  function openIdCardModal(athleteId) {
    return openCredentialModal('athlete', athleteId);
  }

  function openCoachIdCardModal(coachId) {
    return openCredentialModal('coach', coachId);
  }

  window.VH.athleteIdCard = {
    generateQrMatrix: generateQrMatrix,
    renderQrSvg: renderQrSvg,
    buildIdData: buildIdData,
    buildCoachIdData: buildCoachIdData,
    setAthleteDivisionAndRefresh: setAthleteDivisionAndRefresh,
    openIdCardModal: openIdCardModal,
    openCoachIdCardModal: openCoachIdCardModal,
    downloadIdSide: downloadIdSide,
    printIdCard: printIdCard
  };

})(window);
