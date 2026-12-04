/* Buổi 7: các trạng thái thu nhỏ, tính độc lập để có thể lùi/làm lại. */
(() => {
  const clone = (x) => structuredClone(x);
  const record = (out, s, title, note) => out.push({ ...clone(s), title, note });
  const table = (caption, heads, rows) => `<p class="b7-key b7-scroll-hint">Bảng rộng: kéo ngang bên trong khung để xem các cột.</p><div class="tbl-wrap b7-table" tabindex="0"><table class="tbl"><caption>${caption}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([h, ...cells]) => `<tr><th scope="row">${h}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const stats = (pairs) => `<dl class="sim-state b7-stats">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const fmt = (n, digits = 4) => Number(n.toFixed(digits)).toLocaleString('vi-VN', { maximumFractionDigits: digits });
  const pct = (n, digits = 2) => `${fmt(n * 100, digits)}%`;
  const label = (x) => `<span class="b7-badge">${x}</span>`;

  function overflowTrace(choice) {
    const input = [6, 14, 20][choice];
    const out = [];
    const s = { input, copied: 0, active: -1, finished: false };
    const add = (t, n) => record(out, s, t, n);
    add('Chưa chép byte nào', `${input} byte đã gồm byte kết thúc. Vùng đệm chỉ có 8 byte. Bố trí được cố định cho mô hình, không mô phỏng một compiler thật.`);
    const regions = [[0, 8, 'bộ đệm'], [8, 12, 'padding'], [12, 16, 'biến cờ'], [16, 20, 'địa chỉ trả về']];
    regions.forEach(([start, end, name], i) => {
      if (input <= start) return;
      s.copied = Math.min(input, end); s.active = i;
      const here = s.copied - start;
      add(`Chép vào ${name}`, `Đã chép tới byte ${s.copied - 1}: ${here} byte của ${name} vừa bị ghi. Tổng vượt bộ đệm là ${Math.max(0, s.copied - 8)} byte; byte chưa tô chưa bị ghi.`);
    });
    s.finished = true; s.active = -1;
    add('Dừng ở byte kết thúc', input <= 8 ? 'Cả đầu vào vừa trong bộ đệm. Không có byte ngoài vùng bị ghi.' : `Có ${input - 8} byte vượt biên. ${input > 16 ? 'Đã chạm vùng địa chỉ trả về; chưa kết luận mã nào thực sự chạy.' : 'Đã chạm padding và biến cờ, chưa chạm địa chỉ trả về.'} Trong C, thao tác vượt biên là hành vi không xác định.`);
    return out;
  }
  function overflowView(f) {
    const names = ['bộ đệm', 'padding', 'cờ', 'trả về'];
    const type = (i) => i < 8 ? 0 : i < 12 ? 1 : i < 16 ? 2 : 3;
    return `<div class="b7-board"><div class="b7-legend">${names.map((name, i) => `<span class="b7-region b7-region-${i}">${name}</span>`).join('')}</div><ol class="b7-bytes" aria-label="20 byte; chỉ số bắt đầu từ 0">${Array.from({ length: 20 }, (_, i) => `<li class="b7-region-${type(i)} ${i < f.copied ? 'b7-written' : ''} ${f.active === type(i) ? 'b7-current' : ''}"><small>byte ${i}</small><b>${i < f.copied ? i === f.input - 1 ? '\\0' : 'đã ghi' : 'chưa ghi'}</b><span>${names[type(i)]}</span></li>`).join('')}</ol><p class="b7-key">Địa chỉ tăng theo thứ tự số ô. Viền đậm: vùng vừa được ghi; tô màu và chữ “đã ghi”: byte đã chép. Kích thước và thứ tự vùng là giả định.</p></div>${stats([['Đầu vào, gồm \\0', `${f.input} byte`], ['Đã chép', `${f.copied} byte`], ['Ghi vượt bộ đệm', `${Math.max(0, f.copied - 8)} byte`], ['Trạng thái', f.finished ? 'Đã dừng chép' : 'Chưa chép xong']])}`;
  }

  const modPow = (base, exponent, n) => {
    let result = 1;
    for (let i = 0; i < exponent; i += 1) result = result * base % n;
    return result;
  };
  function rsaTrace(choice) {
    const m = [69, 12][choice];
    const out = [];
    const s = { m, c: null, decoded: null, phase: 'Mã hóa · e = 5', powers: [[1, m]], calculations: [], activePower: 1, product: null, chosen: [] };
    const add = (t, n) => record(out, s, t, n);
    add('Đã chọn khóa', 'p = 7, q = 13, N = 91, φ = 72; 5 × 29 = 145 = 2 × 72 + 1. Khóa công khai (5,91), khóa riêng (29,91).');
    [2, 4].forEach((exponent) => {
      const previous = s.powers.at(-1)[1];
      const value = previous * previous % 91;
      s.powers.push([exponent, value]); s.activePower = exponent;
      s.calculations.push(`${previous}² mod 91 = ${value}`);
      add(`Tính phần mũ ${exponent}`, 'Bình phương số dư ở dòng trước rồi lấy dư 91. Không cần dựng toàn bộ lũy thừa nguyên.');
    });
    const fourth = s.powers.at(-1)[1]; s.c = fourth * m % 91; s.chosen = [4, 1];
    s.calculations.push(`${fourth} × ${m} mod 91 = ${s.c}`);
    add('Ghép 5 = 4 + 1', `Bản mã là ${s.c}. Người gửi chỉ cần khóa công khai, chưa dùng d = 29.`);
    s.phase = 'Giải mã · d = 29'; s.powers = [[1, s.c]]; s.chosen = []; s.calculations = []; s.activePower = 1;
    add('Bắt đầu giải mã', `Bây giờ cơ số là bản mã ${s.c}. Cần tính ${s.c}^29 mod 91, với 29 = 16 + 8 + 4 + 1.`);
    [2, 4, 8, 16].forEach((exponent) => {
      const previous = s.powers.at(-1)[1]; const value = previous * previous % 91;
      s.powers.push([exponent, value]); s.activePower = exponent;
      s.calculations.push(`${previous}² mod 91 = ${value}`);
      add(`Giữ số dư cho mũ ${exponent}`, 'Mỗi số dư gói lại một lần bình phương, vẫn cùng cơ số bản mã. Chưa hoàn tất phép giải mã.');
    });
    s.product = 1;
    [16, 8, 4, 1].forEach((exponent) => {
      const value = s.powers.find(([e]) => e === exponent)[1];
      const old = s.product; s.product = old * value % 91; s.chosen.push(exponent); s.activePower = exponent;
      s.calculations.push(`${old} × ${value} mod 91 = ${s.product} (chọn mũ ${exponent})`);
      if (s.chosen.length === 4) s.decoded = s.product;
      add(`Nhân phần mũ ${exponent}`, s.decoded === null ? `Tổng mũ đã ghép là ${s.chosen.reduce((a, b) => a + b, 0)}; kết quả tạm ${s.product}, chưa phải bản rõ cuối.` : `Đã ghép đủ mũ 29. Kết quả ${s.decoded} bằng bản rõ ${m}. Đây là số nhỏ không có padding, chỉ dùng học phép toán.`);
    });
    return out;
  }
  function rsaView(f) {
    return `<div class="b7-board"><p class="b7-key"><b>${f.phase}</b> · Mọi phép nhân lấy dư N = 91.</p>${table('Các lũy thừa đã tính trong giai đoạn hiện tại.', ['Mũ', 'Số dư', 'Dùng trong phép ghép'], f.powers.map(([e, v]) => [label(e), `<b class="${f.activePower === e ? 'b7-ink' : ''}">${v}</b>`, f.chosen.includes(e) ? '✓ đã chọn' : 'chưa chọn']))}<ol class="b7-calculations">${f.calculations.map((x) => `<li><code>${x}</code></li>`).join('') || '<li>Chưa thực hiện phép tính ở giai đoạn này.</li>'}</ol></div>${stats([['Bản rõ ban đầu', f.m], ['Bản mã', f.c ?? 'chưa tính'], ['Tích giải mã tạm', f.product ?? 'chưa ghép'], ['Bản rõ khôi phục', f.decoded ?? 'chưa đủ mũ']])}`;
  }

  function tlsTrace(choice) {
    const out = [];
    const s = { messages: [], client: ['điểm tin cậy CA'], server: ['chứng thư', 'khóa riêng'], certificate: 'chưa nhận', clientKeys: false, serverKeys: false, delivered: false, decision: 'chưa có dữ liệu', stage: 'start' };
    const add = (t, n) => record(out, s, t, n);
    add('Hai đầu chưa có khóa phiên', 'Biến thể RSA lược giảng của sách 2018. Tên đúng dự kiến: nopbai.lop; không chạy mật mã thật.');
    s.messages.push([0, 'nC · số ngẫu nhiên khách', 'gửi']); s.client.push('nC'); s.server.push('nC'); s.stage = 'hello';
    add('Khách gửi nC', 'Máy chủ biết nC nhưng chưa biết bí mật tiền chủ. nC không phải một mật khẩu cần che.');
    s.messages.push([1, 'nS + chứng thư máy chủ', 'nhận']); s.server.push('nS'); s.client.push('nS', 'chứng thư nhận được'); s.certificate = 'đang kiểm tra';
    add('Chủ trả nS và chứng thư', choice === 1 ? 'Chứng thư có chữ ký hợp lệ nhưng mang tên khac.lop, không phải nopbai.lop.' : 'Trình duyệt đã có dữ liệu chứng thư, chưa được mặc nhiên coi nó đúng tên và hợp lệ.');
    s.certificate = choice === 1 ? '× sai tên đích' : '✓ đúng tên, tin cậy, còn hạn'; s.stage = 'verified';
    if (choice === 1) s.decision = 'Dừng ở chứng thư';
    add('Kiểm chứng trước trao bí mật', choice === 1 ? 'Dừng. Chưa tạo/gửi premaster secret, chưa có khóa phiên và không gửi bài.' : 'Các điều kiện của tình huống đều đạt. Mới được tiếp tục tới bí mật tiền chủ.');
    if (choice === 1) return out;
    s.client.push('pms'); s.messages.push([0, 'E_kPublic(pms) · bí mật đã mã hóa', 'gửi']); s.stage = 'pms';
    add('Khách gửi pms đã mã hóa', 'Máy chủ vừa nhận bản mã. Ở bước này chỉ khách có pms dạng rõ trong mô hình.');
    s.server.push('pms');
    add('Chủ giải mã bằng khóa riêng', 'Giờ hai đầu cùng biết nC, nS và pms. Người chỉ nghe các thông điệp công khai không vì thế biết pms.');
    s.clientKeys = true; s.client.push('ms', '4 khóa theo hai chiều');
    add('Khách suy ra khóa', 'Khách tính master secret và bốn khóa của mô hình. Chủ đã có đủ đầu vào nhưng chưa thực hiện bước tính được vẽ kế tiếp.');
    s.serverKeys = true; s.server.push('ms', '4 khóa theo hai chiều'); s.stage = 'keys';
    add('Chủ suy ra cùng các khóa', 'Bốn vai trò là mã hóa C→S, MAC C→S, mã hóa S→C, MAC S→C. Hai đầu đã sẵn sàng dùng khóa đúng chiều.');
    s.messages.push([0, 'Bài + bằng chứng · được bảo vệ', choice === 2 ? 'bị sửa' : 'gửi']); s.stage = 'data';
    add('Dữ liệu tới nơi, chưa chấp nhận', choice === 2 ? 'Bản ghi bị sửa trên đường đi. Chưa giao bài cho ứng dụng trước khi kiểm chứng.' : 'Đã tới đầu chủ dưới dạng được bảo vệ. “Đã nhận” chưa đồng nghĩa “đã chấp nhận”.');
    s.delivered = choice !== 2; s.decision = s.delivered ? '✓ Chấp nhận bài' : '× Từ chối dữ liệu đã sửa'; s.stage = 'done';
    add('Kiểm chứng dữ liệu', s.delivered ? 'Giả định bằng chứng, thứ tự phiên và xử lý bản ghi đều hợp lệ. Bài được giao ứng dụng; tài khoản An vẫn cần xác thực riêng.' : 'Kiểm tra toàn vẹn thất bại nên không giao bài cho ứng dụng. Bắt tay thành công không làm mọi thông điệp sau tự hợp lệ.');
    return out;
  }
  function tlsView(f) {
    const height = 86 + 68 * Math.max(1, f.messages.length);
    const lines = f.messages.map(([dir, title, status], i) => {
      const y = 60 + i * 68;
      return `<g><path class="${status === 'bị sửa' ? 'ln-min' : 'ln-acc'}" d="${dir ? `M570 ${y}H70l8 -4m-8 4l8 4` : `M70 ${y}H570l-8 -4m8 4l-8 4`}"/><text x="320" y="${y - 10}" text-anchor="middle">${title}</text><text x="320" y="${y + 20}" text-anchor="middle" class="annotation">${status === 'bị sửa' ? '× có thay đổi trên đường' : '✓ đã tới đầu kia'}</text></g>`;
    }).join('');
    return `<div class="b7-board"><div class="b7-svg-scroll"><svg class="teaching-svg" viewBox="0 0 640 ${height}" role="img" aria-label="Thời gian đi xuống giữa trình duyệt và máy chủ"><text x="70" y="20" text-anchor="middle">Khách C</text><text x="570" y="20" text-anchor="middle">Chủ S</text><path class="ln-dash" d="M70 30V${height - 10}M570 30V${height - 10}"/>${lines}</svg></div><p class="b7-key">Thời gian đi xuống; chỉ vẽ trao đổi đã xảy ra. Các bước tính/kiểm tra cục bộ thể hiện trong trạng thái và lời giải thích. Trên điện thoại, kéo ngang trong sơ đồ.</p><div class="b7-knowledge"><div><b>Khách đang biết</b><p>${f.client.join(' · ')}</p></div><div><b>Chủ đang biết</b><p>${f.server.join(' · ')}</p></div></div></div>${stats([['Chứng thư', f.certificate], ['Khóa phiên phía khách', f.clientKeys ? 'đã tính' : 'chưa tính'], ['Khóa phiên phía chủ', f.serverKeys ? 'đã tính' : 'chưa tính'], ['Ứng dụng đã nhận bài', f.delivered ? 'có' : 'chưa'], ['Quyết định', f.decision]])}`;
  }

  function saltTrace(choice) {
    const out = [];
    const salts = choice === 0 ? ['', ''] : choice === 1 ? ['S', 'S'] : ['SAn', 'SBinh'];
    const s = { salts, attempts: [], computations: 0, matched: [false, false], active: [], finished: false };
    const add = (t, n) => record(out, s, t, n);
    add('Hai tài khoản cùng mật khẩu sen', 'Máy chủ chỉ giữ salt và giá trị đối chiếu ký hiệu. Tính hết cả bốn ứng viên để so chi phí, kể cả sau khi đã trúng.');
    const groups = [...new Set(salts)];
    groups.forEach((salt) => {
      const accounts = salts.map((v, i) => v === salt ? i : -1).filter((i) => i !== -1);
      ['meo', 'sen', 'lua', 'may'].forEach((candidate) => {
        s.active = accounts; s.computations += 1;
        const hit = candidate === 'sen';
        accounts.forEach((i) => { if (hit) s.matched[i] = true; });
        s.attempts.push({ salt, candidate, accounts, hit });
        add(`Băm ứng viên ${candidate}`, `Một phép tính H(${salt || 'không salt'}, ${candidate}) đối chiếu được ${accounts.length === 2 ? 'cả hai tài khoản' : accounts[0] === 0 ? 'An' : 'Bình'}. ${hit ? 'Khớp giá trị lưu của tài khoản tương ứng; vẫn tiếp tục tính hết danh sách.' : 'Không khớp.'}`);
      });
    });
    s.finished = true; s.active = [];
    add('Đã tính hết danh sách', `Tổng ${s.computations} phép băm cho cả hai tài khoản. ${choice === 2 ? 'Mỗi salt riêng có bốn phép tính riêng.' : 'Cùng đầu vào cho phép dùng một kết quả thử cho cả hai.'} Salt không phải bí mật và không ngăn đoán từng tài khoản.`);
    return out;
  }
  function saltView(f) {
    return `<div class="b7-board"><div class="b7-knowledge">${['An', 'Bình'].map((name, i) => `<div class="${f.active.includes(i) ? 'b7-current' : ''}"><b>${name} · salt ${f.salts[i] || 'không có'}</b><p><code>H(${f.salts[i] || '∅'}, sen)</code></p><span>${f.matched[i] ? '✓ đã có ứng viên khớp' : 'chưa có ứng viên khớp'}</span></div>`).join('')}</div>${table('Mỗi hàng là một phép băm đã làm; nhãn H chỉ là ký hiệu, không phải hash thực.', ['Lượt tính', 'Đầu vào', 'Đối chiếu với', 'Kết quả'], f.attempts.map((a, i) => [i + 1, `<code>H(${a.salt || '∅'}, ${a.candidate})</code>`, a.accounts.map((v) => ['An', 'Bình'][v]).join(' + '), a.hit ? '✓ khớp' : 'không khớp']))}</div>${stats([['Phép băm đã làm', f.computations], ['Ứng viên theo mỗi salt', 4], ['Tài khoản đã tìm khớp', f.matched.filter(Boolean).length], ['Mốc kết thúc', f.finished ? 'Đã thử hết' : 'Còn phép tính']])}`;
  }

  function idsTrace(detectionChoice, falseChoice) {
    const detection = [0.8, 1][detectionChoice]; const falseRate = [0.0001, 0.00001][falseChoice];
    const out = []; const s = { detection, falseRate, bad: null, good: null, tp: null, fn: null, fp: null, tn: null, precision: null, finished: false };
    const add = (t, n) => record(out, s, t, n);
    add('Chưa chia bản ghi', 'Một ngày có 1.000.000 bản ghi; hai vụ xâm nhập, mỗi vụ hiện qua 10 bản ghi. Đếm bản ghi, không đếm vụ.');
    s.bad = 2 * 10; s.good = 1000000 - s.bad;
    add('Chia theo sự thật', `${s.bad} bản ghi thuộc xâm nhập, ${fmt(s.good)} lành. Tỷ lệ xấu chỉ 0,002%. Chưa tính cảnh báo.`);
    s.tp = s.bad * detection; s.fn = s.bad - s.tp;
    add('Áp dụng mức phát hiện', `${pct(detection)} của 20 là ${s.tp} cảnh báo đúng; ${s.fn} bản ghi xấu bị bỏ sót. Chưa tính báo giả trên tập lành.`);
    s.fp = s.good * falseRate; s.tn = s.good - s.fp;
    add('Áp dụng mức báo giả', `${fmt(s.good)} × ${falseRate.toFixed(5)} = ${fmt(s.fp)} báo giả kỳ vọng. Số lẻ là kỳ vọng thống kê, không phải một phần bản ghi thực.`);
    s.precision = s.tp / (s.tp + s.fp); s.finished = true;
    add('Tính phần cảnh báo đúng', `${s.tp} / (${s.tp} + ${fmt(s.fp)}) = ${pct(s.precision)}. Mẫu số chỉ gồm cảnh báo, không phải tất cả bản ghi và không phải chỉ bản ghi xấu.`);
    return out;
  }
  function idsView(f) {
    const value = (n) => n === null ? 'chưa tính' : fmt(n);
    const alarmBar = f.precision === null ? '' : `<div class="b7-alarm-bar" role="img" aria-label="Phần cảnh báo đúng ${pct(f.precision)}; phần còn lại là báo giả kỳ vọng"><span style="width:${f.precision * 100}%"></span><i style="width:${(1 - f.precision) * 100}%"></i></div><p class="b7-key"><span class="b7-good">■ Đúng: ${f.tp}</span> · <span class="b7-bad">■ Giả kỳ vọng: ${fmt(f.fp)}</span>. Thanh chỉ thể hiện tập cảnh báo.</p>`;
    return `<div class="b7-board">${table('Phân loại bản ghi của một ngày. Các ô báo giả/lành không báo là kỳ vọng.', ['Sự thật', 'Có cảnh báo', 'Không cảnh báo', 'Tổng bản ghi'], [['Thuộc xâm nhập', value(f.tp), value(f.fn), value(f.bad)], ['Lành', value(f.fp), value(f.tn), value(f.good)]])}${alarmBar}</div>${stats([['Phát hiện trên tập xấu', pct(f.detection)], ['Báo giả trên tập lành', pct(f.falseRate, 3)], ['Tổng cảnh báo kỳ vọng', f.fp === null ? 'chưa đủ dữ liệu' : fmt(f.tp + f.fp)], ['Cảnh báo đúng / mọi cảnh báo', f.precision === null ? 'chưa tính' : pct(f.precision)]])}`;
  }

  const initialMatrix = () => [
    [['read'], [], [], ['switch']],
    [['read*', 'owner'], ['read', 'write'], ['control'], []],
    [[], [], [], []],
  ];
  const domainNames = ['DAn', 'DLan', 'DBình'];
  function matrixTrace(choice) {
    const out = []; const s = { matrix: initialMatrix(), active: choice === 0 ? 0 : 1, cell: null, result: 'chưa yêu cầu', changes: 0, last: 'chưa có' };
    const add = (t, n) => record(out, s, t, n);
    const set = (row, col, rights) => { s.matrix[row][col] = rights; s.cell = [row, col]; s.changes += 1; };
    const has = (row, col, right) => s.matrix[row][col].some((r) => r === right || r === `${right}*`);
    const check = (row, col, right) => { s.active = row; s.cell = [row, col]; s.result = has(row, col, right) ? '✓ cho phép' : '× từ chối'; s.last = `${domainNames[row]} yêu cầu ${right} trên ${['F', 'G', 'DAn', 'DLan'][col]}`; };
    add('Ma trận ban đầu', 'r = read, w = write; * cho phép truyền quyền trong cùng cột. DBình bắt đầu chưa có quyền. Miền hiện tại quyết định hàng được dùng.');
    if (choice === 0) {
      check(0, 1, 'write'); add('An thử ghi điểm', 'Ô (DAn,G) rỗng. Không có write nên từ chối, chưa thay đổi ma trận.');
      check(0, 3, 'switch'); s.active = 1; s.result = '✓ đã chuyển sang DLan'; s.last = 'DAn → DLan';
      add('Đi qua quyền switch', 'Ô (DAn,DLan) cho phép chuyển. Ma trận không đổi; miền hiện tại đổi sang DLan. Đây là chính sách minh họa quá rộng cho cổng thật.');
      check(1, 1, 'write'); add('Ghi G trong miền mới', 'Hàng DLan có write trên G, nên cùng thao tác ghi giờ được phép. Không cộng gộp hai hàng.');
    } else if ([1, 2, 3].includes(choice)) {
      const limited = choice === 2; const transfer = choice === 3;
      s.cell = [1, 0]; s.last = 'DLan kiểm tra read* trên F'; s.result = '✓ có quyền truyền';
      add('Xét quyền ở nguồn', 'read* chỉ cho truyền read trong cột F, không cho tạo write hoặc chuyển sang cột G.');
      set(2, 0, [limited ? 'read' : 'read*']);
      if (transfer) s.matrix[1][0] = s.matrix[1][0].filter((r) => r !== 'read*');
      s.last = transfer ? 'Chuyển read* từ DLan tới DBình' : limited ? 'Sao chép read tới DBình' : 'Sao chép read* tới DBình'; s.result = '✓ quyền đã cập nhật';
      add(transfer ? 'Chuyển quyền, bỏ ở nguồn' : limited ? 'Chỉ truyền read' : 'Truyền cả khả năng sao chép', transfer ? 'DLan còn owner nhưng không còn read*. Owner quản lý quyền, không tự đồng nghĩa quyền đọc.' : limited ? 'DBình có read, không có dấu *. DLan vẫn giữ read*.' : 'DBình nhận read*, DLan vẫn giữ read*. Một quyền mới chỉ xuất hiện trong cột F.');
      if (transfer) {
        check(1, 0, 'read'); add('Lan thử đọc sau khi chuyển', 'Bị từ chối vì chỉ còn owner. Lan có thể dùng owner để cấp lại theo chính sách, nhưng chưa làm thao tác đó trong tình huống.');
      } else if (limited) {
        s.active = 2; s.cell = [2, 0]; s.result = '× không có read*'; s.last = 'DBình thử truyền read cho DAn';
        add('Bình thử truyền tiếp', 'Không được. Quyền read chỉ cho đọc F; ô DAn không đổi.');
      } else {
        s.active = 2; set(0, 0, ['read*']); s.result = '✓ truyền tiếp thành công'; s.last = 'DBình sao chép read* cho DAn';
        add('Bình truyền tiếp trong cùng cột', 'DBình có read* nên DAn nhận thêm khả năng truyền read. Không có ô G nào đổi.');
      }
    } else if (choice === 4) {
      s.cell = [1, 0]; s.last = 'DLan kiểm tra owner trên F'; s.result = '✓ có owner';
      add('Xét quyền quản lý cột F', 'Owner cho phép thêm hoặc bỏ quyền trong cột F, không phải mọi cột.');
      set(0, 0, ['read', 'write']); s.result = '✓ đã cấp write F cho DAn'; s.last = 'DLan thêm write vào (DAn,F)';
      add('Cấp quyền ghi bài', 'Chỉ ô DAn,F đổi từ read thành read,write.');
      check(0, 0, 'write'); add('An dùng quyền mới', 'An được ghi F vì ma trận đã đổi, không phải do An tự nâng quyền.');
      s.active = 1; s.cell = [1, 1]; s.result = '× không có owner trên G'; s.last = 'DLan thử cấp write G cho DBình';
      add('Không tự cấp sang cột G', 'DLan dùng được G nhưng không có owner trên G trong ma trận này, nên không thực hiện cấp quyền ấy.');
    } else {
      s.cell = [1, 2]; s.last = 'DLan kiểm tra control trên DAn'; s.result = '✓ có control';
      add('Xét quyền quản lý hàng An', 'Control áp dụng lên miền và cho phép bỏ quyền trong hàng của miền ấy.');
      set(0, 0, []); s.result = '✓ đã bỏ read F'; s.last = 'DLan rút read ở hàng DAn';
      add('Bỏ quyền đọc của An', 'Chỉ hàng DAn bị sửa. Quyền đọc của DLan và quyền trên G không đổi.');
      set(0, 3, []); s.last = 'DLan rút switch ở hàng DAn'; s.result = '✓ đã bỏ switch';
      add('Bỏ cả đường chuyển miền', 'Control có thể rút các quyền khác trong hàng An. Nó không cho thêm write trên G.');
      check(0, 3, 'switch'); add('An thử chuyển lại', 'Ô (DAn,DLan) đã rỗng, nên An không còn đi qua đường switch này.');
    }
    return out;
  }
  function matrixView(f) {
    const headers = ['F · bài An', 'G · điểm', 'DAn', 'DLan'];
    return `<div class="b7-board"><p class="b7-key b7-scroll-hint">Ma trận rộng: kéo ngang trong khung để xem các cột miền.</p><div class="tbl-wrap b7-table" tabindex="0"><table class="tbl b7-matrix"><caption>Hàng = miền; cột = đối tượng. Ô viền đậm vừa được xét hoặc đổi; hàng tô là miền đang thực hiện.</caption><thead><tr><th scope="col">Miền</th>${headers.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${f.matrix.map((row, i) => `<tr class="${f.active === i ? 'b7-active-row' : ''}"><th scope="row">${domainNames[i]}${f.active === i ? ' ◀' : ''}</th>${row.map((rights, j) => `<td class="${f.cell?.[0] === i && f.cell?.[1] === j ? 'b7-current' : ''}">${rights.join(', ') || '∅'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="b7-key">read/ write: dùng dữ liệu; read*: thêm quyền truyền; owner: quản lý cột; control: rút quyền hàng; switch: chuyển miền.</p></div>${stats([['Miền hiện tại', domainNames[f.active]], ['Thao tác vừa xét', f.last], ['Kết quả', f.result], ['Lần cập nhật ma trận', f.changes]])}`;
  }

  function revokeTrace(choice) {
    const out = []; const s = { choice, acl: [true, true], generation: 7, cards: [7, 7], entries: [true, true], valid: [null, null], last: 'chưa dùng thẻ', granted: [true, true] };
    const add = (t, n) => record(out, s, t, n);
    const use = (who) => {
      s.valid[who] = choice === 0 ? s.granted[who] : choice === 1 ? s.cards[who] === s.generation : s.entries[who];
      s.last = `${['An', 'Bình'][who]} đọc F: ${s.valid[who] ? '✓ được' : '× bị chặn'}`;
    };
    add('Hai thẻ đọc đã được cấp', 'An và Bình đều có thẻ đọc F. ACL kiểm tra ở lúc cấp mới; cách kiểm tra thẻ đã có phụ thuộc nhánh đang chọn.');
    use(1); add('Bình đọc trước thu hồi', 'Đọc thành công. Bản đã đọc này không bị thu ngược dù quyền tương lai có bị rút.');
    s.acl[1] = false; s.valid = [null, null]; s.last = 'ACL: bỏ quyền cấp mới cho Bình';
    add('Không cấp thẻ mới cho Bình', 'Lần xin mới phải bị từ chối. Chưa có thao tác vô hiệu hóa thẻ đã cấp.');
    if (choice === 0) {
      use(1); add('Dùng lại thẻ cũ', 'Vẫn được trong mô hình chỉ kiểm tra thẻ đã cấp. Xóa ACL không tự thêm một lần tra ACL vào đường dùng cũ.');
      use(0); add('Thẻ An không đổi', 'An cũng vẫn được. Muốn rút thẻ cũ của Bình cần một cơ chế bổ sung.');
    } else if (choice === 1) {
      s.generation = 8; s.valid = [null, null]; s.last = 'Đổi khóa/thế hệ chủ 7 → 8';
      add('Thay thế hệ đối tượng', 'Mọi thẻ 7 đều không còn khớp. Chưa cấp lại cho ai.');
      use(1); add('Bình thử thẻ 7', '7 không bằng 8 nên bị từ chối.');
      use(0); add('An cũng thử thẻ 7', 'An cũng bị từ chối dù ACL của An vẫn cho cấp mới. Thu bằng một khóa chung không chọn lọc.');
      s.cards[0] = 8; s.valid[0] = null; s.last = 'Cấp thẻ 8 cho An theo ACL';
      add('An được cấp lại', 'Chỉ An qua được quy tắc cấp mới; Bình chưa nhận thẻ 8.');
      use(0); add('An dùng thẻ mới', '8 khớp 8 nên An được; kết quả cuối của Bình vẫn là bị chặn.');
    } else {
      s.entries[1] = false; s.valid = [null, null]; s.last = 'Vô hiệu mục trung gian B';
      add('Thu chọn lọc qua hai mục riêng', 'Thẻ An đi qua A, thẻ Bình qua B. Chỉ tắt B, không sửa A hay F.');
      use(1); add('Bình đi qua B', 'B đã vô hiệu nên bị từ chối.');
      use(0); add('An đi qua A', 'A vẫn hoạt động nên được phép. Nếu dùng chung một mục thì không có tính chọn lọc này.');
    }
    return out;
  }
  function revokeView(f) {
    return `<div class="b7-board"><div class="b7-object"><b>F · cùng một đối tượng</b><span>${f.choice === 1 ? `Thế hệ chủ: ${f.generation}` : f.choice === 2 ? 'Gián tiếp riêng: A → F, B → F' : 'Chỉ kiểm tra thẻ đã cấp khi dùng'}</span></div><div class="b7-knowledge">${['An', 'Bình'].map((name, i) => `<div><b>Thẻ đọc của ${name}</b><p>${f.choice === 1 ? `Thẻ thế hệ ${f.cards[i]}` : f.choice === 2 ? `Thẻ → mục ${['A', 'B'][i]}: ${f.entries[i] ? 'hoạt động' : '× vô hiệu'}` : 'Đã cấp, chưa bị vô hiệu'}</p><span>Đã kiểm tra lần dùng gần nhất: ${f.valid[i] === null ? 'chưa xét lại' : f.valid[i] ? '✓ cho phép' : '× từ chối'}</span></div>`).join('')}</div>${table('ACL ở đường cấp thẻ mới, tách khỏi đường dùng thẻ đã có.', ['Tài khoản', 'Được cấp mới'], [['An', f.acl[0] ? 'có' : 'không'], ['Bình', f.acl[1] ? 'có' : 'không']])}</div>${stats([['Thao tác vừa xảy ra', f.last], ['Dữ liệu đã đọc trước đó', 'Không thu ngược được'], ['Mốc tác động', 'Lần kiểm tra sau cập nhật']])}`;
  }

  function stackTrace(choice) {
    const out = [];
    const s = { choice, frames: choice === 0 ? [{ name: 'Networking.open', allowed: true, privileged: false }, { name: 'Applet.gui', allowed: false, privileged: false }] : [{ name: 'Networking.open', allowed: true, privileged: false }, { name: 'URLLoader.get', allowed: choice === 1, privileged: true }, { name: 'Applet.gui', allowed: false, privileged: false }], examined: [], active: -1, result: 'chưa kiểm tra', finished: false };
    const add = (t, n) => record(out, s, t, n);
    add('Yêu cầu mở proxy cố định', 'Mô hình Java 2018/SE 8; khung mới nhất ở trên. Không xét context kế thừa hay quyền giới hạn bổ sung.');
    for (let i = 0; i < s.frames.length; i += 1) {
      const frame = s.frames[i]; s.active = i; s.examined.push(i);
      if (!frame.allowed) {
        s.result = `× từ chối tại ${frame.name}`; s.finished = true;
        add('Miền hiện tại thiếu quyền', `${frame.name} không có quyền kết nối đích. Từ chối trước khi xét liệu dấu privileged có thể dừng đi ra ngoài hay không.`);
        break;
      }
      if (frame.privileged) {
        s.result = `✓ cho phép tại ${frame.name}`; s.finished = true;
        add('Khung có quyền và có privileged', 'Dừng đi ra các khung ngoài. Thư viện nhận trách nhiệm cho dịch vụ hẹp, không tạo quyền mới cho applet.');
        break;
      }
      s.result = 'khung này đạt, còn đi ra';
      add(`Xét ${frame.name}`, 'Miền khung này có quyền nhưng không có dấu dừng privileged, nên phải kiểm tra tiếp người gọi ở ngoài.');
    }
    return out;
  }
  function stackView(f) {
    return `<div class="b7-board"><p class="b7-key">Mới nhất ở trên → đi dần ra người gọi cũ hơn. Chỉ miền có quyền mới được dùng dấu privileged để dừng thành công.</p><ol class="b7-stack">${f.frames.map((x, i) => `<li class="${f.active === i ? 'b7-current' : ''} ${f.examined.includes(i) ? 'b7-examined' : ''}"><b>${x.name}</b><span>quyền mở proxy: ${x.allowed ? 'có' : 'không'}</span><span>${x.privileged ? 'doPrivileged: có' : 'không đánh dấu'}</span><small>${f.examined.includes(i) ? '✓ đã xét' : 'chưa xét'}</small></li>`).join('')}</ol></div>${stats([['Khung đã kiểm tra', f.examined.length], ['Kết quả', f.result], ['Trạng thái', f.finished ? 'Đã quyết định' : 'Chưa xong']])}`;
  }

  const labs = {
    overflow: { title: 'Chép tới đâu thì vượt biên?', subtitle: '20 byte: buffer 8, padding 4, cờ 4, địa chỉ trả về 4. Cố định thứ tự; không mô phỏng mã máy hay compiler thật.', controls: [['Đầu vào đã gồm byte kết thúc', ['6 byte', '14 byte', '20 byte']]], trace: overflowTrace, view: overflowView },
    rsa: { title: 'Từ bản rõ tới số dư rồi trở lại', subtitle: 'RSA thu nhỏ: p7, q13, N91, e5, d29. Không padding; số 69 của sách, số 12 tự dựng. Chỉ học phép toán.', controls: [['Bản rõ', ['69 · ví dụ sách', '12 · đổi dữ kiện']]], trace: rsaTrace, view: rsaView },
    tls: { title: 'Khi nào hai đầu mới có cùng bí mật?', subtitle: 'Biến thể RSA lược giảng của sách 2018, không phải TLS 1.3. Tên đích nopbai.lop; mọi số và khóa chỉ là nhãn, không chạy mật mã.', controls: [['Tình huống', ['Phiên hợp lệ', 'Tên chứng thư sai', 'Thông điệp bị sửa']]], trace: tlsTrace, view: tlsView },
    salt: { title: 'Một phép băm dùng lại được cho ai?', subtitle: 'Hai tài khoản cùng mật khẩu sen; 4 ứng viên meo, sen, lua, may. Tính hết danh sách; H là ký hiệu, không phải phép băm thực.', controls: [['Cách dùng salt', ['Không salt', 'Dùng chung salt S', 'Salt riêng từng tài khoản']]], trace: saltTrace, view: saltView },
    ids: { title: 'Cảnh báo đúng chiếm bao nhiêu?', subtitle: '1.000.000 bản ghi/ngày; 2 vụ × 10 bản ghi = 20 bản ghi xấu. Tính kỳ vọng thống kê, không đếm số vụ từ số cảnh báo.', controls: [['Phát hiện bản ghi xấu', ['80%', '100%']], ['Báo giả trên bản ghi lành', ['0,01%', '0,001%']]], trace: idsTrace, view: idsView },
    matrix: { title: 'Miền nào, ô nào, quyền nào?', subtitle: '3 miền; F là bài An, G là điểm. Các nhánh đều bắt đầu cùng ma trận. Switch sang miền chấm là chính sách minh họa, quá rộng cho cổng thật.', controls: [['Thao tác cần theo', ['Chuyển miền', 'Sao chép đầy đủ', 'Sao chép hạn chế', 'Chuyển quyền', 'Owner · quản lý cột', 'Control · rút quyền hàng']]], trace: matrixTrace, view: matrixView },
    revoke: { title: 'Quyền đã cấp có tự biến mất?', subtitle: 'An và Bình đã có thẻ đọc F. ACL chỉ kiểm tra khi cấp mới. So ba đường dùng thẻ cũ; mô hình tự dựng, không khẳng định mọi descriptor thực.', controls: [['Cơ chế', ['Chỉ đổi ACL', 'Đổi thế hệ chung', 'Thu chọn lọc qua gián tiếp']]], trace: revokeTrace, view: revokeView },
    stack: { title: 'Ai chịu trách nhiệm cho lời gọi?', subtitle: 'Java trong sách 2018; một quyền mở proxy cố định. Bỏ qua context kế thừa, mã native và các dạng doPrivileged có giới hạn thêm.', controls: [['Chuỗi gọi', ['Applet gọi trực tiếp', 'Qua thư viện có quyền', 'Thư viện thiếu quyền']]], trace: stackTrace, view: stackView },
  };
  function mount(host, lab) {
    const titleId = `${host.id}-title`;
    host.innerHTML = `<section class="sim b7-lab" aria-labelledby="${titleId}"><div class="sim-h"><div class="ttl" id="${titleId}">${lab.title}<small>${lab.subtitle}</small></div><div class="sim-ctl b7-options">${lab.controls.map(([name, options], i) => `<label for="${host.id}-select-${i}">${name}<select id="${host.id}-select-${i}">${options.map((option) => `<option>${option}</option>`).join('')}</select></label>`).join('')}</div></div><div class="sim-ctl lab-steps"></div><p class="sim-note" aria-live="polite" aria-atomic="true"></p><div class="lab-view"></div></section>`;
    const selects = [...host.querySelectorAll('select')];
    const view = host.querySelector('.lab-view'); const note = host.querySelector('.sim-note'); let frames;
    const reset = window.mountLabSteps(host, (index) => {
      const f = frames[index]; note.innerHTML = `<b>${f.title}.</b> ${f.note}`; view.innerHTML = lab.view(f);
    }, { play: true });
    const load = () => { frames = lab.trace(...selects.map((select) => select.selectedIndex)); reset(frames.length); };
    selects.forEach((select) => select.addEventListener('change', load)); load();
  }
  document.querySelectorAll('[data-lab]').forEach((host) => mount(host, labs[host.dataset.lab]));
})();
