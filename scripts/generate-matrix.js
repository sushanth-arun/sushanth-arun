/**
 * Realistic Contribution Matrix Generator
 * No arc reactor. Just honest commit intensity & mild chaos.
 */

const fs = require('fs');
const path = require('path');

async function fetchContributions(username) {
  try {
    const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`);
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Direct contributions API failed, falling back to empty grid:', err.message);
  }
  return null;
}

function generateSvg(data) {
  const total = data?.total?.lastYear ?? 0;
  const contributions = data?.contributions || [];

  // Group into weeks (52 weeks x 7 days)
  const weeks = [];
  let currentWeek = [];
  for (let i = 0; i < contributions.length; i++) {
    currentWeek.push(contributions[i]);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  // Last 52 weeks across the full card width
  const displayWeeks = weeks.slice(-52);

  const cellSize = 12;
  const cellGap = 3.5;
  const gridStartX = 48;
  const gridStartY = 74;

  // Low = lazy/dark, Red = omg I've been up to some shit
  const colorMap = {
    0: '#161b22',
    1: '#1f4e79',
    2: '#00b4d8',
    3: '#8a2be2',
    4: '#ff1e42'
  };

  let cellsSvg = '';
  let monthLabelsSvg = '';
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;

  displayWeeks.forEach((week, wIdx) => {
    const firstDay = week[0];
    if (firstDay?.date) {
      const m = new Date(firstDay.date).getMonth();
      if (m !== lastMonth && wIdx < displayWeeks.length - 1) {
        const mx = gridStartX + wIdx * (cellSize + cellGap);
        monthLabelsSvg += `<text x="${mx.toFixed(1)}" y="${gridStartY - 10}" fill="#8b949e" font-size="9.5" class="mono">${monthNames[m]}</text>\n`;
        lastMonth = m;
      }
    }

    week.forEach((day, dIdx) => {
      const x = gridStartX + wIdx * (cellSize + cellGap);
      const y = gridStartY + dIdx * (cellSize + cellGap);
      const level = day.level || 0;
      const fill = colorMap[level] || colorMap[0];
      const count = day.count || 0;

      const stroke = level === 0 ? 'stroke="#21262d" stroke-width="0.6"' : '';
      const glow = level === 4 ? 'filter="url(#glowRed)"' : '';

      let vibe = 'suspiciously lazy';
      if (level === 1) vibe = 'barely moved';
      else if (level === 2) vibe = 'actually coding';
      else if (level === 3) vibe = 'locked in';
      else if (level === 4) vibe = 'omg I\'ve been up to some shit';

      cellsSvg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${fill}" ${stroke} ${glow}>
        <title>${day.date}: ${count} commits — ${vibe}</title>
      </rect>\n`;
    });
  });

  const maxGridWidth = displayWeeks.length * (cellSize + cellGap);
  const svgWidth = Math.max(880, Math.ceil(gridStartX + maxGridWidth + 32));
  const svgHeight = 250;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}" fill="none">
  <defs>
    <filter id="glowRed" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="2.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>

  <style>
    .mono { font-family: 'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  </style>

  <!-- Realistic Dark Terminal Container -->
  <rect x="1" y="1" width="${svgWidth - 2}" height="${svgHeight - 2}" rx="8" fill="#0d1117" stroke="#30363d" stroke-width="1.2" />

  <!-- Top Bar -->
  <g class="mono">
    <text x="24" y="30" fill="#c9d1d9" font-size="11.5" font-weight="600">$ git log --since="1 year ago" --format=chaos</text>
    <text x="${svgWidth - 24}" y="30" text-anchor="end" fill="#58a6ff" font-size="10.5" font-weight="600">${total} commits / yr</text>
  </g>
  <line x1="20" y1="42" x2="${svgWidth - 20}" y2="42" stroke="#21262d" stroke-width="1" />

  <!-- Month Labels -->
  ${monthLabelsSvg}

  <!-- Day Labels -->
  <g class="mono" font-size="9" fill="#6e7681">
    <text x="22" y="${gridStartY + 1 * (cellSize + cellGap) + 9.5}">Mon</text>
    <text x="22" y="${gridStartY + 3 * (cellSize + cellGap) + 9.5}">Wed</text>
    <text x="22" y="${gridStartY + 5 * (cellSize + cellGap) + 9.5}">Fri</text>
  </g>

  <!-- Contribution Grid -->
  ${cellsSvg}

  <!-- Honest Legend -->
  <g class="mono" font-size="9.5" fill="#8b949e">
    <text x="24" y="${svgHeight - 26}">lazy</text>
    <rect x="56" y="${svgHeight - 36}" width="11" height="11" rx="2" fill="#161b22" stroke="#21262d" stroke-width="0.6" />
    <rect x="72" y="${svgHeight - 36}" width="11" height="11" rx="2" fill="#1f4e79" />
    <rect x="88" y="${svgHeight - 36}" width="11" height="11" rx="2" fill="#00b4d8" />
    <rect x="104" y="${svgHeight - 36}" width="11" height="11" rx="2" fill="#8a2be2" />
    <rect x="120" y="${svgHeight - 36}" width="11" height="11" rx="2" fill="#ff1e42" filter="url(#glowRed)" />
    <text x="140" y="${svgHeight - 26}" fill="#ff4d6d" font-weight="600">omg I've been up to some shit</text>

    <text x="${svgWidth - 24}" y="${svgHeight - 26}" text-anchor="end" fill="#6e7681">synced daily • no arc reactor harmed</text>
  </g>
</svg>`;
}

async function main() {
  console.log('Fetching contributions for sushanth-arun...');
  const data = await fetchContributions('sushanth-arun');
  const svg = generateSvg(data);

  const assetsDir = path.join(__dirname, '..', 'assets');
  if (!fs.existsSync(assetsDir)) {
    fs.mkdirSync(assetsDir, { recursive: true });
  }

  const outPath = path.join(assetsDir, 'contribution-matrix.svg');
  fs.writeFileSync(outPath, svg, 'utf8');
  console.log(`Generated realistic contribution matrix at ${outPath}`);
}

main().catch(err => {
  console.error('Error generating contribution matrix:', err);
  process.exit(1);
});
