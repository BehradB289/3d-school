import * as THREE from 'three';
import type { SadraProjectorMode } from './types';

export interface SadraProjectorScreen {
  texture: THREE.CanvasTexture;
  renderFrame: (mode: SadraProjectorMode, elapsed: number, strikeProgress: number) => void;
  dispose: () => void;
}

/**
 * Live 1024×512 tactical projector CanvasTexture projected onto Sadra Hall's East whiteboard.
 * Switches smoothly from a clean executive whiteboard to a Call-of-Duty-Warzone-style cyber-defense
 * radar briefing, target lock-on, missile strike trajectory, shockwave blast, and Legend trophy screen.
 */
export function createSadraProjectorScreen(): SadraProjectorScreen {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let lastDrawTime = -1;
  let lastMode: SadraProjectorMode | null = null;

  const drawGrid = (accent: string, alpha: number) => {
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawScanlines = (elapsed: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < 512; y += 4) {
      ctx.fillRect(0, y, 1024, 1.5);
    }
    const barY = (elapsed * 120) % 512;
    const grad = ctx.createLinearGradient(0, barY - 24, 0, barY + 24);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, barY - 24, 1024, 48);
    ctx.restore();
  };

  const drawHeaderBar = (badgeText: string, statusText: string, danger: boolean) => {
    ctx.fillStyle = danger ? 'rgba(127, 29, 29, 0.85)' : 'rgba(12, 34, 64, 0.88)';
    ctx.fillRect(0, 0, 1024, 54);
    ctx.fillStyle = danger ? '#ef4444' : '#38bdf8';
    ctx.fillRect(0, 52, 1024, 3);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = danger ? '#fecaca' : '#e0f2fe';
    ctx.fillText(badgeText, 996, 36);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px monospace';
    ctx.fillStyle = danger ? '#fca5a5' : '#7dd3fc';
    ctx.fillText(statusText, 24, 34);
  };

  const renderFrame = (mode: SadraProjectorMode, elapsed: number, strikeProgress: number) => {
    // Throttle standby or steady redraws to ~15 FPS so it looks silky smooth with near-zero CPU cost
    if (mode === 'standby' && lastMode === 'standby') return;
    if (mode !== 'strike' && lastMode === mode && elapsed - lastDrawTime < 0.075) return;
    lastDrawTime = elapsed;
    lastMode = mode;

    ctx.clearRect(0, 0, 1024, 512);

    if (mode === 'standby') {
      const bg = ctx.createLinearGradient(0, 0, 0, 512);
      bg.addColorStop(0, '#f8fafc');
      bg.addColorStop(1, '#eef2f6');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 996, 484);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 34px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('سالن جلسات صدرا • مجتمع آموزشی علوم پزشکی شیراز', 512, 232);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 22px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('مرکز نشست‌های علمی، پژوهشی و نمایشگاه دانش‌آموزی', 512, 286);
      texture.needsUpdate = true;
      return;
    }

    if (mode === 'victory') {
      const bg = ctx.createRadialGradient(512, 240, 30, 512, 256, 560);
      bg.addColorStop(0, '#1e3a5f');
      bg.addColorStop(0.55, '#09182e');
      bg.addColorStop(1, '#040914');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, 512);
      drawGrid('#f59e0b', 0.14);

      // Golden rotating sunburst behind trophy emblem
      ctx.save();
      ctx.translate(512, 212);
      ctx.rotate(elapsed * 0.35);
      for (let i = 0; i < 16; i++) {
        ctx.rotate((Math.PI * 2) / 16);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-14, -155);
        ctx.lineTo(14, -155);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Trophy emblem circle
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(512, 206, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.fill();
      ctx.font = '68px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏆', 512, 230);
      ctx.restore();

      drawHeaderBar(
        'عملیات دفاع از نمایشگاه با موفقیت کامل شد • سایت جعلی غیرفعال شد',
        'MISSION ACCOMPLISHED // LEGEND STATUS',
        false
      );

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 40px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('کاپ دفاع از نمایشگاه علوم پزشکی شیراز', 512, 354);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 28px Vazirmatn, Tahoma, sans-serif';
      ctx.fillText('شما به‌عنوان «اسطوره نمایشگاه» ثبت شدید!', 512, 412);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px monospace';
      ctx.fillText('FAKE-EXPO-NODE STATUS: 100% NEUTRALIZED  |  OFFICIAL EXHIBITION SECURED', 512, 466);
      drawScanlines(elapsed);
      texture.needsUpdate = true;
      return;
    }

    // Warzone-style Dark Tactical Command Center Base
    const bg = ctx.createRadialGradient(512, 270, 40, 512, 270, 580);
    bg.addColorStop(0, '#0c1f38');
    bg.addColorStop(0.65, '#050d1a');
    bg.addColorStop(1, '#02050b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 512);
    drawGrid(mode === 'armed' || mode === 'strike' ? '#ef4444' : '#38bdf8', 0.14);

    // Tactical Radar Center (Left-Center at 340, 285)
    const radarX = 330;
    const radarY = 285;
    const radarR = 172;
    const isDanger = mode === 'alert' || mode === 'armed' || mode === 'strike';

    // Concentric radar rings
    ctx.save();
    ctx.strokeStyle = isDanger ? 'rgba(248, 113, 113, 0.42)' : 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2;
    [0.33, 0.66, 1.0].forEach((f) => {
      ctx.beginPath();
      ctx.arc(radarX, radarY, radarR * f, 0, Math.PI * 2);
      ctx.stroke();
    });
    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(radarX - radarR - 18, radarY);
    ctx.lineTo(radarX + radarR + 18, radarY);
    ctx.moveTo(radarX, radarY - radarR - 18);
    ctx.lineTo(radarX, radarY + radarR + 18);
    ctx.stroke();

    // Rotating radar sweep wedge
    const sweepAngle = elapsed * (mode === 'armed' ? 3.2 : 1.7);
    ctx.beginPath();
    ctx.moveTo(radarX, radarY);
    ctx.arc(radarX, radarY, radarR, sweepAngle - 0.55, sweepAngle);
    ctx.closePath();
    ctx.fillStyle = isDanger ? 'rgba(239, 68, 68, 0.22)' : 'rgba(56, 189, 248, 0.22)';
    ctx.fill();

    // Target Coordinates (Fake 3D Clone Server Blip)
    const targetX = radarX + 74;
    const targetY = radarY - 46;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.0);
    const destroyed = mode === 'strike' && strikeProgress >= 0.68;

    if (!destroyed) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 16 + pulse * 14, 0, Math.PI * 2);
      ctx.stroke();

      // Lock-on brackets
      const br = mode === 'tracking' || mode === 'armed' || mode === 'strike' ? 22 : 34;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.strokeRect(targetX - br, targetY - br, br * 2, br * 2);

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(targetX, targetY, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = '#fca5a5';
      ctx.textAlign = 'left';
      ctx.fillText('FAKE-EXPO-NODE [LOCKED]', targetX + 26, targetY - 8);
      ctx.fillStyle = '#fde68a';
      ctx.fillText('29.6258° N, 52.5311° E', targetX + 26, targetY + 12);
    }

    // Origin Point (Shiraz Medical School HQ — Sadra Ops Center)
    const hqX = radarX - 96;
    const hqY = radarY + 86;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(hqX, hqY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('SADRA HQ', hqX - 24, hqY + 22);

    // Missile Trajectory & Massive Blast during STRIKE!
    if (mode === 'strike') {
      const flightT = Math.min(1, strikeProgress / 0.68);
      const ctrlX = (hqX + targetX) * 0.5 - 30;
      const ctrlY = Math.min(hqY, targetY) - 95;

      // Dashed trajectory preview
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hqX, hqY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, targetX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Active missile trail + warhead
      const mx =
        (1 - flightT) * (1 - flightT) * hqX +
        2 * (1 - flightT) * flightT * ctrlX +
        flightT * flightT * targetX;
      const my =
        (1 - flightT) * (1 - flightT) * hqY +
        2 * (1 - flightT) * flightT * ctrlY +
        flightT * flightT * targetY;

      if (flightT < 1) {
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hqX, hqY);
        ctx.quadraticCurveTo(ctrlX, ctrlY, mx, my);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mx, my, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.stroke();
      } else {
        // Shockwave Explosion!
        const blastT = Math.min(1, (strikeProgress - 0.68) / 0.32);
        const blastR = 18 + blastT * 170;
        const expGrad = ctx.createRadialGradient(targetX, targetY, 4, targetX, targetY, blastR);
        expGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        expGrad.addColorStop(0.32, 'rgba(251, 191, 36, 0.88)');
        expGrad.addColorStop(0.68, 'rgba(239, 68, 68, 0.62)');
        expGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = expGrad;
        ctx.beginPath();
        ctx.arc(targetX, targetY, blastR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5 * (1 - blastT * 0.6);
        ctx.beginPath();
        ctx.arc(targetX, targetY, blastR * 1.15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Right-Side Tactical Intel Dossier Panel (X: 550..994, Y: 76..482)
    ctx.save();
    ctx.fillStyle = 'rgba(7, 17, 34, 0.86)';
    ctx.strokeStyle = isDanger ? 'rgba(239, 68, 68, 0.65)' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2;
    ctx.fillRect(552, 76, 444, 408);
    ctx.strokeRect(552, 76, 444, 408);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px Vazirmatn, Tahoma, sans-serif';
    ctx.fillStyle = isDanger ? '#f87171' : '#38bdf8';
    const panelTitle =
      mode === 'alert'
        ? 'پرونده امنیتی: نمایشگاه جعلی غیرمجاز'
        : mode === 'tracking'
          ? 'ردیابی زنده سرور سایت جعلی'
          : mode === 'armed'
            ? 'موشک سایبری آماده شلیک!'
            : strikeProgress >= 0.68
              ? 'برخورد مستقیم • سایت جعلی غیرفعال شد!'
              : 'موشک سایبری در مسیر هدف...';
    ctx.fillText(panelTitle, 974, 122);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 19px Vazirmatn, Tahoma, sans-serif';
    const lines =
      mode === 'alert'
        ? [
            '• راه‌اندازی نمایشگاه تقلبی به نام مدرسه ما',
            '• تلاش برای گمراه کردن بازدیدکنندگان نمایشگاه',
            '• وضعیت: تهدید فعال شناسایی شد',
            '• دستور فرمانده: ردیابی و پاک‌سازی کامل',
          ]
        : mode === 'tracking'
          ? [
              '• ماهواره شناسایی: متصل (۹۹.۸٪ دقت)',
              '• سرور نمایشگاه جعلی: روی رادار قفل شد',
              '• حفره امنیتی سرور تقلبی کشف گردید',
              '• آماده فعال‌سازی کنسول شلیک صدرا',
            ]
          : mode === 'armed'
            ? [
                '• کد هدف: FAKE-EXPO-SERVER',
                '• موشک سایبری دفاعی: مسلح و آماده',
                '• کنسول قرمز روی میز جلوی شما فعال شد',
                '• برای پاک‌سازی سایت جعلی دکمه شلیک را بزنید!',
              ]
            : strikeProgress >= 0.68
              ? [
                  '• سرور نمایشگاه جعلی: ۱۰۰٪ غیرفعال شد',
                  '• نمایشگاه اصلی علوم پزشکی شیراز امن است',
                  '• اهدای کاپ دفاع از نمایشگاه در حال ثبت...',
                  '• درجه افتخاری: اسطوره نمایشگاه 🏆',
                ]
              : [
                  '• سرعت موشک: ماخ ۴.۲ — هدایت دقیق',
                  '• قفل لیزری روی سرور هدف: فعال',
                  '• فاصله تا برخورد: لحظاتی دیگر...',
                  '• همه سیستم‌های دفاعی در وضعیت سبز',
                ];

    lines.forEach((line, idx) => {
      ctx.fillText(line, 974, 174 + idx * 42);
    });

    // Bottom Progress / Signal Waveform Bar inside Dossier
    const barX = 576;
    const barY = 382;
    const barW = 396;
    const barH = 74;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.strokeRect(barX, barY, barW, barH);

    // Animated tactical signal bars
    for (let i = 0; i < 24; i++) {
      const h = 14 + Math.abs(Math.sin(elapsed * 5.2 + i * 0.65)) * 46;
      ctx.fillStyle =
        mode === 'armed' || mode === 'strike'
          ? i % 3 === 0
            ? '#ef4444'
            : '#f59e0b'
          : '#38bdf8';
      ctx.fillRect(barX + 10 + i * 16, barY + barH - 8 - h, 10, h);
    }
    ctx.restore();

    const headerTitle =
      mode === 'strike' && strikeProgress >= 0.68
        ? 'هدف منهدم شد • نمایشگاه جعلی به‌طور کامل غیرفعال شد'
        : mode === 'armed'
          ? 'هشدار قرمز • کنسول شلیک موشک فعال شد'
          : 'اتاق عملیات صدرا • پرونده دفاع از نمایشگاه علوم پزشکی شیراز';
    const headerStatus =
      mode === 'strike'
        ? `STRIKE PROGRESS: ${Math.round(strikeProgress * 100)}%`
        : mode === 'armed'
          ? 'WEAPON ARMED // AWAITING LAUNCH'
          : 'TAC-OPS LIVE // VRM BRIEFING';
    drawHeaderBar(headerTitle, headerStatus, isDanger);
    drawScanlines(elapsed);

    texture.needsUpdate = true;
  };

  renderFrame('standby', 0, 0);

  return {
    texture,
    renderFrame,
    dispose: () => {
      texture.dispose();
    },
  };
}
