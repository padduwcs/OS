/* Mô phỏng bộ nhớ cho Buổi 4. Các trạng thái được tính lại khi đổi dữ liệu. */
(() => {
  const options = (items) => Object.entries(items)
    .map(([value, label]) => `<option value="${value}">${label}</option>`).join('');

  function mount(root, lab) {
    const headingId = `${root.id}-ten`;
    root.classList.add('sim', 'memory-lab');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-labelledby', headingId);
    root.innerHTML = `
      <header class="sim-h">
        <h4 class="ttl" id="${headingId}">${lab.title}<small>${lab.prompt}</small></h4>
        <div class="sim-ctl">
          <div class="mem-selects">${lab.selects.map(([name, label, items]) =>
            `<label>${label}<select name="${name}">${options(items)}</select></label>`).join('')}</div>
        </div>
      </header>
      <div class="sim-ctl lab-steps"></div>
      <p class="sim-note" aria-live="polite" aria-atomic="true"></p>
      <div class="sim-illustration"></div>`;

    const controls = [...root.querySelectorAll('select')];
    const note = root.querySelector('.sim-note');
    const visual = root.querySelector('.sim-illustration');
    let states;
    const reset = window.mountLabSteps(root, (cursor) => {
      const state = states[cursor];
      note.textContent = state.note;
      visual.innerHTML = lab.render(state);
    }, { play: true });

    function restart() {
      states = lab.steps(Object.fromEntries(controls.map(({ name, value }) => [name, value])));
      reset(states.length);
    }

    controls.forEach((control) => control.addEventListener('change', restart));
    restart();
  }

  function card(label, value, tone = '') {
    return `<div class="mem-card ${tone}"><span>${label}</span><strong>${value}</strong></div>`;
  }

  const fitRules = { first: 'First fit', best: 'Best fit', worst: 'Worst fit' };
  const allocationEvents = {
    queue: [{ name: 'A', size: 4 }, { name: 'B', size: 8 }, { name: 'C', size: 10 }],
    release: [{ name: 'A', size: 4 }, { name: 'B', size: 3 }, { name: 'A' }, { name: 'B' }, { name: 'C', size: 10 }]
  };

  function mergeHoles(blocks) {
    const merged = [];
    for (const block of blocks) {
      const last = merged.at(-1);
      if (last?.type === 'free' && block.type === 'free') last.size += block.size;
      else merged.push({ ...block });
    }
    return merged;
  }

  const allocation = {
    title: 'Mô phỏng cấp phát liên tục',
    prompt: 'Nhìn vùng trống lớn nhất trước khi dự đoán yêu cầu tiếp theo.',
    selects: [
      ['rule', 'Thuật toán', fitRules],
      ['scenario', 'Tình huống', { queue: 'Cấp 4, 8 rồi 10 KiB', release: 'Cấp phát rồi trả A và B' }]
    ],
    steps({ rule, scenario }) {
      const events = allocationEvents[scenario];
      let blocks = [
        { start: 0, size: 8, type: 'free' },
        { start: 8, size: 3, type: 'used', name: 'X' },
        { start: 11, size: 5, type: 'free' },
        { start: 16, size: 2, type: 'used', name: 'Y' },
        { start: 18, size: 12, type: 'free' }
      ];
      const states = [{ blocks, events, index: -1, note: 'RAM có ba vùng trống, ngăn bởi hai vùng đang dùng X và Y. Các địa chỉ tính từ 0 KiB.' }];
      events.forEach(({ name, size }, index) => {
        let note;
        let active;
        let waiting = false;
        if (size === undefined) {
          const released = blocks.find((block) => block.name === name);
          blocks = mergeHoles(blocks.map((block) =>
            block === released ? { start: block.start, size: block.size, type: 'free' } : block));
          const hole = blocks.find((block) =>
            block.start <= released.start && released.start < block.start + block.size);
          active = hole.start;
          note = hole.size > released.size
            ? `Trả ${name} rồi gộp với vùng trống kề. Vùng trống bắt đầu ở ${hole.start} KiB nay dài ${hole.size} KiB.`
            : `Trả ${name}. Hai bên không có vùng trống kề để gộp, nên khối dài ${hole.size} KiB trở thành một vùng trống riêng.`;
        } else {
          const choices = blocks.filter((block) => block.type === 'free' && block.size >= size);
          if (rule === 'best') choices.sort((a, b) => a.size - b.size);
          if (rule === 'worst') choices.sort((a, b) => b.size - a.size);
          const hole = choices[0];
          if (hole) {
            const allocated = { start: hole.start, size, type: 'new', name };
            const remainder = hole.size - size;
            blocks = blocks.flatMap((block) => {
              if (block !== hole) return [block];
              if (!remainder) return [allocated];
              return [allocated, { start: hole.start + size, size: remainder, type: 'free' }];
            });
            active = hole.start;
            note = `${fitRules[rule]} chọn vùng ${hole.size} KiB ở mốc ${hole.start}. Cấp ${size} KiB cho ${name}${remainder ? ` và để lại ${remainder} KiB trống liền sau` : ', vừa đủ vùng trống'}.`;
          } else {
            const holes = blocks.filter((block) => block.type === 'free');
            const total = holes.reduce((sum, block) => sum + block.size, 0);
            const largest = Math.max(0, ...holes.map((block) => block.size));
            waiting = true;
            note = `${name} cần ${size} KiB và phải chờ. Tổng trống ${total} KiB nhưng vùng liền lớn nhất chỉ ${largest} KiB.`;
          }
        }
        states.push({ blocks, events, index, active, waiting, note });
      });
      return states;
    },
    render({ blocks, events, index, active, waiting }) {
      const holes = blocks.filter(({ type }) => type === 'free');
      const free = holes.reduce((sum, block) => sum + block.size, 0);
      const largest = Math.max(0, ...holes.map(({ size }) => size));
      return `
        <ol class="sim-path mem-events" aria-label="Thứ tự yêu cầu">${events.map(({ name, size }, i) =>
          `<li${i === index ? ' aria-current="step"' : ''} class="${i < index ? 'done' : ''} ${i === index && waiting ? 'mem-waiting' : ''}">${size === undefined ? `Trả ${name}` : `${name} xin ${size} KiB`}${i === index && waiting ? ' · chờ' : ''}</li>`).join('')}</ol>
          <div class="mem-group-title">RAM theo địa chỉ tăng dần (KiB)</div>
        <div class="mem-strip" aria-hidden="true">${blocks.map(({ start, size, type, name }) =>
          `<span class="mem-block ${type} ${start === active ? 'mem-active' : ''}" style="flex-grow:${size}">${name || ''}</span>`).join('')}</div>
        <div class="mem-cards">${blocks.map(({ start, size, type, name }) =>
          card(`${start}–${start + size - 1}`, `${name || 'Trống'} · ${size}`, `${type === 'free' ? 'mem-free' : ''} ${active === start ? 'mem-active' : ''}`)).join('')}</div>
        <div class="mem-stats">Tổng trống <b>${free} KiB</b> <span aria-hidden="true">·</span> Vùng trống lớn nhất <b>${largest} KiB</b></div>`;
    }
  };

  const pageSize = 256;
  const pageTable = [
    { frame: 6, write: true },
    { frame: 2, write: false },
    { frame: 9, write: true },
    { frame: null, write: true }
  ];
  const references = {
    nearby: [{ address: 585 }, { address: 600 }],
    boundary: [{ address: 255 }, { address: 256 }],
    denied: [{ address: 273, write: true }],
    absent: [{ address: 788 }]
  };
  const accessName = (write) => write ? 'Ghi' : 'Đọc';
  const permissions = (entry) => entry.write ? 'Đọc, ghi' : 'Chỉ đọc';

  const translation = {
    title: 'Mô phỏng dịch địa chỉ qua TLB',
    prompt: 'Trang 256 byte. Tách số trang và độ lệch rồi theo dõi đường tra.',
    selects: [['scenario', 'Tình huống', {
      nearby: 'Hai địa chỉ trong cùng trang',
      boundary: 'Hai địa chỉ qua ranh giới trang',
      denied: 'Ghi vào trang chỉ đọc',
      absent: 'Đọc trang chưa có trong RAM'
    }]],
    steps({ scenario }) {
      const requests = references[scenario];
      const cache = new Map();
      const states = [{ requests, index: -1, cache: [], note: 'TLB đang trống. Bảng trang thuộc ứng dụng xem ảnh.' }];
      requests.forEach(({ address, write }, index) => {
        const page = Math.floor(address / pageSize);
        const offset = address % pageSize;
        const lookup = cache.has(page) ? 'Trúng TLB' : 'Trượt TLB';
        const current = { requests, index, page, offset, address };
        const add = (stage, note, extra = {}) =>
          states.push({ ...current, stage, note, cache: [...cache], ...extra });

        add('split', `${accessName(write)} địa chỉ ${address}. Chia cho ${pageSize} được số trang ${page}, dư ${offset}.`);
        add('tlb', cache.has(page)
          ? `TLB có sẵn ánh xạ cho trang ${page}. Dùng khung và quyền từ mục này.`
          : `TLB chưa có mục cho trang ${page}. MMU chuyển sang tra bảng trang.`, { lookup });
        const entry = cache.get(page) ?? pageTable[page];
        const { frame } = entry;
        if (!cache.has(page)) {
          const finding = frame === null ? 'trang hợp lệ nhưng đang vắng' : `khung ${frame}, quyền ${permissions(entry).toLowerCase()}`;
          add('table', `Mục trang ${page} cho biết ${finding}.`, { lookup, entry });
        }
        if (frame === null) {
          add('stop', 'Phần cứng báo lỗi trang. Kernel sẽ xử lý trước khi có thể dịch lại.', { lookup, entry, outcome: 'Trang vắng' });
        } else if (write && !entry.write) {
          add('stop', 'Quyền của trang chỉ cho phép đọc. Phép ghi bị chặn và không tới RAM.', { lookup, entry, outcome: 'Vi phạm quyền' });
        } else {
          const physical = frame * pageSize + offset;
          cache.set(page, entry);
          add('ram', `Truy cập byte ${offset} trong khung ${frame}. Địa chỉ vật lý là ${frame} × ${pageSize} + ${offset} = ${physical}.`, { lookup, entry, outcome: physical });
        }
      });
      return states;
    },
    render({ requests, index, page, offset, stage, lookup, cache, entry, outcome }) {
      const styleFor = (target) => stage === target ? 'mem-active' : '';
      const addressLine = (label, kind, number) => `<div class="offset-line">
        <strong>${label}</strong><div><span>${number === undefined ? 'Chưa có kết quả' : `${kind} ${number}`}</span>
          <div class="offset-track" aria-hidden="true">${number === undefined ? ''
            : `<i style="--offset:${offset * 100 / pageSize}%"></i>`}</div>
          ${number === undefined ? '' : `<small>Độ lệch ${offset} byte</small>`}
        </div></div>`;
      return `
        <ol class="sim-path mem-events" aria-label="Các yêu cầu bộ nhớ">${requests.map(({ address, write }, i) =>
          `<li${i === index ? ' aria-current="step"' : ''} class="${i < index ? 'done' : ''}">${accessName(write)} ${address}</li>`).join('')}</ol>
        <div class="offset-pair">
          ${addressLine('Địa chỉ ảo', 'Trang', page)}
          ${addressLine('Địa chỉ vật lý', 'Khung', stage === 'ram' ? entry.frame : undefined)}
        </div>
        <div class="mem-cards mem-translate">
          ${card('Tra TLB', lookup || 'Chưa tra', styleFor('tlb'))}
          ${card('Ánh xạ và quyền', entry ? `${entry.frame === null ? 'Vắng' : `f = ${entry.frame}`} · ${permissions(entry)}` : 'Chưa có', styleFor('table'))}
          ${card('Kết quả', outcome ?? 'Đang chờ', stage === 'stop' ? 'mem-error' : styleFor('ram'))}
        </div>
        <p class="mem-stats">Mục đã lưu trong TLB <b>${cache.map(([p, pte]) =>
          `p${p} → f${pte.frame}`).join(' · ') || 'Trống'}</b></p>
        <div class="tbl-wrap mem-table">
          <table class="tbl mem-lab-table">
            <caption>Bảng trang của ứng dụng xem ảnh</caption>
            <thead><tr><th scope="col">Trang</th><th scope="col">Có mặt</th><th scope="col">Khung</th><th scope="col">Quyền</th></tr></thead>
            <tbody>${pageTable.map((row, p) => `
              <tr class="${p === page && stage === 'table' ? 'mem-active' : ''}"><th scope="row">${p}</th>
                <td>${row.frame === null ? 'Không' : 'Có'}</td><td>${row.frame ?? '—'}</td><td>${permissions(row)}</td>
              </tr>`).join('')}</tbody>
          </table>
        </div>`;
    }
  };

  const fault = {
    title: 'Mô phỏng xử lý lỗi trang',
    prompt: 'Quan sát khung F2, bảng trang và lúc tiến trình phải chờ.',
    selects: [['scenario', 'Tình huống', {
      free: 'Đọc từ tệp, còn khung trống',
      clean: 'Thu hồi một trang sạch',
      dirty: 'Thu hồi một trang bẩn',
      zero: 'Cấp trang toàn số 0',
      illegal: 'Đọc địa chỉ ngoài ánh xạ'
    }]],
    steps({ scenario }) {
      const illegal = scenario === 'illegal';
      const zero = scenario === 'zero';
      const dirty = scenario === 'dirty';
      const victim = dirty || scenario === 'clean';
      const page = illegal ? 'E' : 'D';
      const origin = zero ? 'Vùng mới' : 'Tệp ảnh';
      let current = {
        stage: 'start', victim, dirty, page, origin, mapped: false, illegal,
        oldMapping: victim, frame: victim ? `B · ${dirty ? 'bẩn' : 'sạch'}` : 'Trống',
        process: 'Đang chạy', reads: 0, writes: 0,
        note: illegal ? 'Địa chỉ yêu cầu thuộc trang E nằm ngoài các vùng đã ánh xạ.'
          : `Ứng dụng sắp đọc D. Trang thuộc ${zero ? 'một vùng mới được cấp' : 'tệp ảnh'} và chưa có trong RAM.`
      };
      const states = [current];
      const set = (stage, note, changes = {}) => {
        current = { ...current, stage, note, ...changes };
        states.push(current);
      };
      set('trap', `CPU báo lỗi trang khi dịch địa chỉ thuộc ${page}. Kernel nhận quyền điều khiển.`, {
        process: 'Trong kernel'
      });
      if (illegal) {
        set('reject', 'Kernel xác định địa chỉ nằm ngoài vùng đã ánh xạ. Tiến trình nhận lỗi truy cập, khung và bộ đếm I/O giữ nguyên.', {
          process: 'Nhận lỗi truy cập'
        });
        return states;
      }

      set('check', `Kernel xác nhận D hợp lệ và được đọc. ${zero ? 'Nội dung ban đầu toàn số 0.' : 'Nội dung cần đọc nằm trong tệp ảnh.'}`);
      if (victim) {
        set('select', `RAM trong mô hình đã kín. Kernel chọn F2 chứa B làm khung thu hồi. B ${dirty ? 'đã bị sửa' : 'còn bản gốc trong tệp'}.`);
        if (dirty) {
          set('write', 'Kernel chặn ánh xạ cũ của B, vô hiệu hóa mục TLB tương ứng và bắt đầu ghi B ra vùng hoán đổi. Tiến trình đợi I/O.', {
            oldMapping: false, frame: 'Đang ghi B', process: 'Chờ ghi B', writes: 1
          });
        }
        set('reserve', dirty
          ? 'Ghi xong B. F2 đã có thể dùng cho D, còn B có bản trong vùng hoán đổi.'
          : 'Kernel gỡ ánh xạ của B và vô hiệu hóa mục TLB cũ. Có thể đọc lại B từ tệp, nên F2 được dùng ngay mà không cần ghi B.', {
          oldMapping: false, frame: 'Dành cho D', process: 'Trong kernel'
        });
      } else {
        set('reserve', 'Kernel lấy F2 từ danh sách khung trống và dành cho trang D.', { frame: 'Dành cho D' });
      }

      if (zero) {
        set('zero', 'Kernel đặt mọi byte trong F2 về 0. Chưa cần đọc thiết bị hay đánh dấu bảng trang có mặt.', { frame: 'D · toàn số 0' });
      } else {
        set('read', 'Kernel yêu cầu thiết bị đọc trang D vào F2. Ứng dụng chờ dữ liệu. CPU có thể chạy tiến trình khác.', {
          frame: 'Đang nạp D', process: 'Chờ đọc D', reads: 1
        });
      }
      set('map', zero
        ? 'Khung đã được khởi tạo. Kernel cập nhật mục bảng trang để D trỏ tới F2.'
        : 'Đọc xong. Kernel đặt D có mặt ở F2 và đưa ứng dụng vào hàng đợi sẵn sàng.', {
        mapped: true, frame: 'D', process: zero ? 'Trong kernel' : 'Sẵn sàng'
      });
      set('retry', zero
        ? 'CPU trở lại lệnh đang dở, dịch D sang F2 và đọc byte đã được khởi tạo.'
        : 'Khi được cấp CPU, ứng dụng thử lại lệnh đọc. Lần này trang D đã có mặt ở F2.', { process: 'Đang chạy' });
      return states;
    },
    render(state) {
      const { stage, victim, dirty, page, origin, mapped, illegal, oldMapping, frame, process, reads, writes } = state;
      const frameStage = ['select', 'write', 'reserve', 'read', 'zero'].includes(stage);
      return `
        <div class="mem-cards">
          ${card('Tiến trình xem ảnh', process, stage === 'reject' ? 'mem-error'
            : ['read', 'write'].includes(stage) ? 'mem-waiting' : 'mem-active')}
          ${card('Khung RAM F2', frame, frameStage ? 'mem-active' : '')}
          ${card('I/O đã yêu cầu', `${reads} đọc · ${writes} ghi`, ['read', 'write'].includes(stage) ? 'mem-active' : '')}
        </div>
        <div class="fault-route" aria-label="Giai đoạn xử lý lỗi trang">
          ${[
            ['Báo lỗi', ['trap']],
            ['Xét quyền', ['check', 'reject']],
            ['Chuẩn bị khung', ['select', 'write', 'reserve']],
            ['Đưa dữ liệu vào RAM', ['read', 'zero']],
            ['Cập nhật bảng trang', ['map']],
            ['Thử lại lệnh', ['retry']],
          ].map(([label, stages]) => `<span${stages.includes(stage) ? ' aria-current="step"' : ''}>${label}</span>`).join('')}
        </div>
        <div class="tbl-wrap mem-table">
          <table class="tbl mem-lab-table">
            <caption>Bảng trang rút gọn của tình huống</caption>
            <thead><tr><th scope="col">Trang</th><th scope="col">Trạng thái</th><th scope="col">Khung</th><th scope="col">Nguồn dữ liệu</th></tr></thead>
            <tbody>
              ${victim ? `<tr class="${['write', 'reserve'].includes(stage) ? 'mem-active' : ''}">
                <th scope="row">B</th><td>${oldMapping ? 'Có mặt' : 'Vắng'}</td><td>${oldMapping ? 'F2' : '—'}</td>
                <td>${dirty ? (oldMapping ? 'Bản sửa trong RAM' : stage === 'write' ? 'Đang ghi ra vùng hoán đổi' : 'Vùng hoán đổi') : 'Tệp gốc'}</td>
              </tr>` : ''}
              <tr class="${stage === 'reject' ? 'mem-error' : ['check', 'map', 'retry'].includes(stage) ? 'mem-active' : ''}">
                <th scope="row">${page}</th><td>${illegal ? 'Ngoài ánh xạ' : mapped ? 'Có mặt' : 'Vắng'}</td>
                <td>${mapped ? 'F2' : '—'}</td><td>${illegal ? '—' : origin}</td>
              </tr>
            </tbody>
          </table>
        </div>`;
    }
  };

  const replacementRules = { fifo: 'FIFO', opt: 'OPT', lru: 'LRU', clock: 'Clock' };
  const pageTraces = {
    scan: 'B C E D A F E D E C E D B A B C'.split(' '),
    locality: 'A B A C B C A B D E D E D E'.split(' ')
  };
  const nextUse = (trace, page, index) => {
    const next = trace.indexOf(page, index + 1);
    return next < 0 ? Infinity : next + 1;
  };

  function runReplacement(trace, capacity, rule) {
    const frames = Array(capacity).fill(null);
    let faults = 0;
    let hand = 0;
    const snapshot = (slot = -1, message = 'Mọi khung đều trống.') => ({
      frames: frames.map((entry) => entry && { ...entry }), faultCount: faults, hand, slot, message
    });
    const states = [snapshot()];

    trace.forEach((page, index) => {
      const turn = index + 1;
      let slot = frames.findIndex((entry) => entry?.page === page);
      if (slot >= 0) {
        frames[slot].last = turn;
        frames[slot].referenced = 1;
        const effect = {
          fifo: 'Giữ nguyên thứ tự nạp.',
          opt: 'Giữ nguyên các trang.',
          lru: `Cập nhật lượt dùng gần nhất của ${page} thành ${turn}.`,
          clock: `Đặt R của ${page} thành 1. Kim giữ nguyên.`
        };
        states.push(snapshot(slot, `Trúng F${slot}. ${effect[rule]}`));
        return;
      }

      faults += 1;
      slot = frames.indexOf(null);
      let message;
      if (slot >= 0) {
        message = `Lỗi trang. Nạp ${page} vào F${slot} còn trống.`;
      } else if (rule === 'clock') {
        const cleared = [];
        while (frames[hand].referenced) {
          frames[hand].referenced = 0;
          cleared.push(frames[hand].page);
          hand = (hand + 1) % capacity;
        }
        slot = hand;
        message = `Lỗi trang. ${cleared.length ? `Xóa R của ${cleared.join(', ')}. ` : ''}${frames[slot].page} có R = 0 nên nhường F${slot} cho ${page}.`;
      } else {
        // Khi bằng nhau, giữ ứng viên có chỉ số khung nhỏ hơn.
        slot = 0;
        for (let i = 1; i < capacity; i += 1) {
          const candidate = frames[i];
          const victim = frames[slot];
          const earlier = (rule === 'fifo' && candidate.loaded < victim.loaded)
            || (rule === 'lru' && candidate.last < victim.last);
          const later = rule === 'opt' && nextUse(trace, candidate.page, index) > nextUse(trace, victim.page, index);
          if (earlier || later) slot = i;
        }
        const victim = frames[slot];
        let reason;
        if (rule === 'fifo') reason = `vào sớm nhất (lượt ${victim.loaded})`;
        if (rule === 'lru') reason = `lâu nhất chưa dùng (lần cuối ở lượt ${victim.last})`;
        if (rule === 'opt') {
          const use = nextUse(trace, victim.page, index);
          reason = Number.isFinite(use) ? `có lần dùng tiếp xa nhất (lượt ${use})` : 'không còn lượt dùng';
        }
        message = `Lỗi trang. ${victim.page} ${reason}, nhường F${slot} cho ${page}.`;
      }

      frames[slot] = { page, loaded: turn, last: turn, referenced: 1 };
      if (rule === 'clock') hand = (slot + 1) % capacity;
      states.push(snapshot(slot, message));
    });
    return states;
  }

  const replacement = {
    title: 'Mô phỏng thay trang với 3 và 4 khung',
    prompt: 'Hai hàng xử lý cùng một chuỗi. Hãy đoán bên nào sẽ lỗi ở lượt tới.',
    selects: [
      ['rule', 'Thuật toán', replacementRules],
      ['scenario', 'Chuỗi tham chiếu', { scan: 'Quét ảnh rồi quay lại', locality: 'Xem kỹ hai vùng ảnh' }]
    ],
    steps({ rule, scenario }) {
      const trace = pageTraces[scenario];
      const runs = [3, 4].map((capacity) => runReplacement(trace, capacity, rule));
      return runs[0].map((first, cursor) => {
        const second = runs[1][cursor];
        const index = cursor - 1;
        let note = cursor === 0 ? 'Cả hai bên bắt đầu trống. Chọn một thuật toán rồi tiến từng lượt.'
          : `CPU tham chiếu trang ${trace[index]} ở lượt ${cursor}.`;
        if (cursor === trace.length) {
          note += ` Kết thúc chuỗi với ${first.faultCount} lỗi ở 3 khung và ${second.faultCount} lỗi ở 4 khung.`;
          if (rule === 'fifo' && first.faultCount < second.faultCount) {
            note += ' Thêm một khung làm tăng số lỗi, đúng như nghịch lý Belady.';
          }
        }
        const history = runs.map((run) => run.slice(1, cursor + 1)
          .map(({ faultCount }, i) => faultCount > run[i].faultCount));
        return { rule, trace, index, panels: [first, second], history, note };
      });
    },
    render({ rule, trace, index, panels, history }) {
      return `
        <table class="mem-fault-history">
          <caption>Cùng chuỗi tham chiếu · × lỗi trang · ✓ trúng</caption>
          <thead><tr><th scope="col">Trang</th>${trace.map((page, i) =>
            `<th scope="col"${i === index ? ' aria-current="step"' : ''} aria-label="Lượt ${i + 1}, trang ${page}">${page}</th>`).join('')}</tr></thead>
          <tbody>${history.map((run, count) => `<tr><th scope="row">${count + 3} khung</th>
            ${trace.map((_, i) => {
              if (i >= run.length) return '<td></td>';
              const fault = run[i];
              return `<td class="${fault ? 'fault-cell' : 'hit-cell'}" aria-label="${fault ? 'Lỗi trang' : 'Trúng'}">${fault ? '×' : '✓'}</td>`;
            }).join('')}</tr>`).join('')}</tbody>
        </table>
        ${panels.map(({ frames, faultCount, hand, slot, message }) => `
          <div class="mem-panel" data-capacity="${frames.length}">
            <div class="mem-panel-heading"><h5>${frames.length} khung</h5><p>Lỗi trang <b class="mem-fault-count">${faultCount}</b></p></div>
            <div class="mem-cards mem-frames">${frames.map((entry, i) => {
              const pointer = rule === 'clock' && hand === i ? ' · Kim' : '';
              const position = `F${i}${pointer}`;
              if (!entry) return card(position, 'Trống', 'mem-free');
              const use = nextUse(trace, entry.page, index);
              const label = {
                fifo: `Nạp ở lượt ${entry.loaded}`,
                lru: `Dùng ở lượt ${entry.last}`,
                opt: Number.isFinite(use) ? `Dùng tiếp lượt ${use}` : 'Không dùng lại',
                clock: `R = ${entry.referenced}`
              };
              return card(position, `${entry.page}<small>${label[rule]}</small>`, i === slot ? 'mem-active' : '');
            }).join('')}</div>
            <p class="mem-result">${message}</p>
          </div>`).join('')}`;
    }
  };

  /* Bảng trang: cùng ánh xạ, ba cách tìm. Số lượt xét không phải số I/O. */
  const walkTable = (caption, headers, rows, active = -1) => `<div class="tbl-wrap mem-table"><table class="tbl mem-lab-table"><caption>${caption}</caption><thead><tr>${headers.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map((row, i) => `<tr class="${i === active ? 'mem-active' : ''}">${row.map((x, j) => j ? `<td>${x}</td>` : `<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const facts = (rows) => `<dl class="mem-facts">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  const walkEntries = Array.from({ length: 16 }, (_, frame) => ({ frame, pid: frame === 2 ? 8 : [9, 12].includes(frame) ? 7 : null, page: frame === 2 || frame === 9 ? 1029 : frame === 12 ? 1030 : null }));
  const pageWalk = {
    title: 'Tìm khung của cùng một địa chỉ bằng ba cách',
    prompt: 'Tiến trình An có PID 7. Trang 4 KiB; các ánh xạ trong mô hình đều hợp lệ. Bỏ qua TLB. Đếm mục đã xét, không dùng số đó để suy EAT.',
    selects: [
      ['method', 'Cấu trúc', { hierarchical: 'Hai cấp', hashed: 'Bảng băm', inverted: 'Bảng đảo · duyệt minh họa' }],
      ['example', 'Địa chỉ', { first: 'Trang 1.029, độ lệch 73', second: 'Trang 1.030, độ lệch 88' }]
    ],
    steps({ method, example }) {
      const page = example === 'first' ? 1029 : 1030;
      const offset = example === 'first' ? 73 : 88;
      const target = example === 'first' ? 9 : 12;
      const s = { method, address: page * 4096 + offset, split: false, page, offset, outer: 1, inner: page - 1024, bucket: null, phase: 'start', active: -1, probes: 0, frame: null, physical: null };
      const states = []; const add = (note) => states.push({ ...structuredClone(s), note });
      add(`An cần dịch địa chỉ ${s.address.toLocaleString('vi-VN')}. Kết quả khung chưa được tìm ra.`);
      s.split = true; s.phase = 'split';
      add(`Chia cho 4.096 được trang ${page.toLocaleString('vi-VN')}, dư ${offset}. Với hai cấp, ${page} = 1 × 1.024 + ${s.inner}.`);
      if (method === 'hierarchical') {
        s.phase = 'outer'; s.active = 1; s.probes += 1;
        add('Xét mục 1 của bảng cấp trên: nó dẫn tới bảng con B1. Chưa lấy được số khung từ mục cấp trên này.');
        s.phase = 'inner'; s.active = s.inner; s.probes += 1; s.frame = target;
        add(`Xét B1[${s.inner}] để lấy số khung ${target}. Chỉ mục thứ hai chọn mục trong B1, không phải chọn khung trực tiếp.`);
      } else if (method === 'hashed') {
        s.bucket = page % 4; s.phase = 'hash'; s.active = -1;
        add(`Tính h(${page}) = ${page} mod 4 = ${s.bucket}. Ngăn này chứa hai khóa khác nhau, nên phải so khóa thật.`);
        const other = s.bucket === 1 ? 5 : 6;
        s.phase = 'chain'; s.active = 0; s.probes += 1;
        add(`Phần tử đầu có khóa ${other}, không phải ${page}. Cùng giá trị băm chưa đủ để lấy khung của phần tử này.`);
        s.active = 1; s.probes += 1; s.frame = target;
        add(`Phần tử tiếp theo có khóa ${page}, khớp yêu cầu. Lấy số khung ${target} từ chính phần tử đó.`);
      } else {
        s.phase = 'search';
        for (const entry of walkEntries) {
          s.active = entry.frame; s.probes += 1;
          if (entry.pid === 7 && entry.page === page) {
            s.frame = entry.frame;
            add(`Dòng ${entry.frame} giữ đúng (PID 7, trang ${page}). Số thứ tự dòng cho biết số khung: ${entry.frame}.`);
            break;
          }
          add(entry.pid === null ? `Dòng ${entry.frame} rảnh, không chứa cặp cần tìm.` : `Dòng ${entry.frame} giữ (PID ${entry.pid}, trang ${entry.page}). Không khớp đủ cả hai thành phần, nên tiếp tục.`);
        }
      }
      s.phase = 'done'; s.active = -1; s.physical = s.frame * 4096 + offset;
      add(`Giữ độ lệch ${offset}: địa chỉ vật lý = ${s.frame} × 4.096 + ${offset} = ${s.physical.toLocaleString('vi-VN')}. Các cấu trúc khác nhau cho cùng kết quả trong mô hình.`);
      return states;
    },
    render(s) {
      let tables;
      if (s.method === 'hierarchical') {
        tables = walkTable('Vài mục của bảng gốc (bảng đầy đủ có 1.024 mục)', ['Chỉ mục', 'Dẫn tới'], [['0', 'B0 hoặc chưa cấp'], ['1', 'B1'], ['…', '…']], s.phase === 'outer' ? 1 : -1)
          + walkTable('Các mục cần xét trong B1', ['Chỉ mục', 'Số khung'], [['5', '9'], ['6', '12']], s.phase === 'inner' ? s.inner - 5 : -1);
      } else if (s.method === 'hashed') {
        const bucket = s.bucket;
        const rows = bucket === null ? [['—', 'Chưa chọn ngăn']] : [[bucket === 1 ? 5 : 6, bucket === 1 ? 6 : 4], [s.page, s.page === 1029 ? 9 : 12]];
        tables = walkTable(bucket === null ? 'Chưa tính h(p)' : `Chuỗi ngăn ${bucket}; đi từ dòng trên xuống`, ['Khóa trang thật', 'Số khung'], rows, s.phase === 'chain' ? s.active : -1);
      } else {
        tables = walkTable('Bảng đảo gồm 16 dòng, mỗi dòng một khung vật lý', ['Khung', 'PID', 'Trang đang giữ'], walkEntries.map((x) => [x.frame, x.pid ?? '—', x.page ?? 'Trống']), s.phase === 'search' ? s.active : -1);
      }
      return `<div class="mem-cards">${card('Địa chỉ ảo', s.address.toLocaleString('vi-VN'))}${card('Trang / độ lệch', s.split ? `${s.page} / ${s.offset}` : 'Chưa tách')}${card('Đang tìm cho', 'PID 7 · An')}</div>${tables}${facts([['Khung tìm được', s.frame ?? 'Chưa biết'], ['Địa chỉ vật lý', s.physical === null ? 'Chưa ghép' : s.physical.toLocaleString('vi-VN')], ['Mục đã xét', s.probes]])}`;
    }
  };

  /* Slab: ô rảnh và trang vật lý được trả là hai đơn vị khác nhau. */
  const slab = {
    title: 'Cấp đối tượng, tái dùng ô và trả slab rỗng',
    prompt: 'Một slab 4 KiB có 4 ô đối tượng 1 KiB. Bỏ qua metadata/căn chỉnh. Ưu tiên slab dùng dở, rồi slab rỗng; chỉ tạo thêm khi hết ô.',
    selects: [['scenario', 'Tình huống', { reuse: 'Trả O2 rồi cấp O4', grow: 'Đầy slab, nhận slab mới' }]],
    steps({ scenario }) {
      const s = { slabs: [{ id: 0, slots: Array(4).fill(null) }], returned: 0, active: null };
      const states = []; const add = (note) => states.push({ ...structuredClone(s), note });
      add('Cache đã có slab S0 rỗng. Bốn ô có thể cấp, nhưng trang này đã thuộc cache.');
      function allocate(name) {
        let target = s.slabs.find((x) => x.slots.some(Boolean) && x.slots.includes(null)) ?? s.slabs.find((x) => x.slots.every((v) => v === null));
        if (!target) {
          target = { id: s.slabs.length, slots: Array(4).fill(null) }; s.slabs.push(target); s.active = null;
          add(`Các slab đang giữ đều đầy. Nhận một trang để tạo S${target.id} rỗng; chưa đặt ${name} vào ô nào.`);
        }
        const slot = target.slots.indexOf(null); target.slots[slot] = name; s.active = `${target.id}-${slot}`;
        add(`Cấp ${name} ở S${target.id}, ô ${slot}. Slab này dùng ${target.slots.filter(Boolean).length}/4 ô; số trang giữ cho cache là ${s.slabs.length}.`);
      }
      function release(name) {
        const target = s.slabs.find((x) => x.slots.includes(name)); const slot = target.slots.indexOf(name);
        target.slots[slot] = null; s.active = `${target.id}-${slot}`;
        add(`Trả ${name}: ô ${slot} của S${target.id} rảnh. Còn ${target.slots.filter(Boolean).length} đối tượng trong slab; chưa tự trả trang vật lý chỉ vì một ô được giải phóng.`);
      }
      ['O1', 'O2', 'O3'].forEach(allocate);
      if (scenario === 'reuse') { release('O2'); allocate('O4'); }
      else {
        allocate('O4'); allocate('O5'); release('O2'); allocate('O6');
        ['O1', 'O3', 'O4', 'O6'].forEach(release);
        s.slabs = s.slabs.filter((x) => x.id !== 0); s.returned = 1; s.active = null;
        add('S0 đã hoàn toàn rỗng. Chính sách minh họa chọn trả trang của S0 xuống tầng cấp khung; S1 vẫn phải giữ vì O5 còn sống.');
      }
      s.active = null;
      add(scenario === 'reuse' ? 'O4 tái dùng đúng ô O2 đã trả. Cache vẫn giữ một trang và có ba đối tượng sống.' : 'Cache còn S1 với O5. Các lần trả ô chỉ làm rảnh ô; bước trả slab rỗng mới giảm số trang giữ cho cache.');
      return states;
    },
    render(s) {
      const used = s.slabs.reduce((n, x) => n + x.slots.filter(Boolean).length, 0);
      return `<div class="mem-slabs">${s.slabs.map((x) => {
        const count = x.slots.filter(Boolean).length; const status = count === 0 ? 'Rỗng' : count === 4 ? 'Đầy' : 'Dùng dở';
        return `<section class="mem-slab"><div class="mem-group-title">S${x.id} · ${status} · ${count}/4 ô</div><ol class="mem-slab-slots">${x.slots.map((name, i) => `<li class="${name ? 'live' : 'empty'} ${s.active === `${x.id}-${i}` ? 'current' : ''}"><small>ô ${i}</small><b>${name ?? 'Rảnh'}</b><span>1 KiB</span></li>`).join('')}</ol></section>`;
      }).join('')}</div>${facts([['Đối tượng sống', used], ['Trang giữ cho cache', s.slabs.length], ['Ô rảnh trong cache', s.slabs.length * 4 - used], ['Trang đã trả xuống dưới', s.returned]])}`;
    }
  };

  /* Cùng 16 phần tử, đổi thứ tự đi và số khung dữ liệu. */
  const matrix = {
    title: 'Duyệt ma trận có thể đổi số lỗi trang',
    prompt: '4 × 4 số nguyên, mỗi số 4 byte; trang mô hình 16 byte. Mỗi hàng một trang; mảng bắt đầu ở địa chỉ 0. Chỉ đếm trang dữ liệu, thay bằng LRU.',
    selects: [['order', 'Thứ tự', { row: 'Theo hàng', column: 'Theo cột' }], ['capacity', 'Khung dữ liệu', { one: '1 khung', four: '4 khung' }]],
    steps({ order, capacity }) {
      const count = capacity === 'one' ? 1 : 4;
      const positions = Array.from({ length: 16 }, (_, i) => order === 'row' ? [Math.floor(i / 4), i % 4] : [i % 4, Math.floor(i / 4)]);
      const s = { positions, index: -1, row: null, col: null, address: null, frames: Array(count).fill(null), faults: 0, hits: 0, victim: null, outcome: 'Chưa truy cập' };
      const states = []; const add = (note) => states.push({ ...structuredClone(s), note });
      add('Các khung dữ liệu ban đầu trống. Mỗi lần chạm phần tử chỉ cần trang của hàng chứa nó.');
      positions.forEach(([row, col], i) => {
        s.index = i; s.row = row; s.col = col; s.address = (row * 4 + col) * 4; s.victim = null;
        let slot = s.frames.findIndex((f) => f?.page === row);
        const hit = slot >= 0;
        if (hit) { s.hits += 1; s.outcome = 'Trúng'; }
        else {
          s.faults += 1; s.outcome = 'Lỗi trang'; slot = s.frames.indexOf(null);
          if (slot < 0) { slot = s.frames.reduce((best, f, j) => f.last < s.frames[best].last ? j : best, 0); s.victim = s.frames[slot].page; }
        }
        s.frames[slot] = { page: row, last: i };
        add(`Phần tử [${row}][${col}] ở địa chỉ ${s.address}, trang ${row}, độ lệch ${col * 4}. ${hit ? `Trang đã ở F${slot}, không nạp thêm.` : `Nạp trang ${row} vào F${slot}${s.victim === null ? ' đang trống' : `, thay trang ${s.victim}`}.`} Tổng lỗi ${s.faults}.`);
      });
      return states;
    },
    render(s) {
      const visited = new Set(s.positions.slice(0, s.index + 1).map(([r, c]) => `${r}-${c}`));
      return `<div class="mem-matrix" role="table" aria-label="Ma trận 4 hàng, mỗi hàng một trang">${Array.from({ length: 4 }, (_, r) => `<div class="mem-matrix-row" role="row"><b>p${r}</b>${Array.from({ length: 4 }, (_, c) => `<div role="cell" class="${visited.has(`${r}-${c}`) ? 'visited' : ''} ${s.row === r && s.col === c ? 'current' : ''}"><small>[${r}][${c}]</small><span>${visited.has(`${r}-${c}`) ? '0' : '·'}</span></div>`).join('')}</div>`).join('')}</div><div class="mem-cards">${s.frames.map((f, i) => card(`F${i}`, f ? `Trang ${f.page}` : 'Trống', f?.page === s.row ? 'mem-active' : '')).join('')}</div>${facts([['Phần tử đã xử lý', `${s.index + 1}/16`], ['Địa chỉ vừa chạm', s.address ?? '—'], ['Lỗi trang', s.faults], ['Trúng', s.hits], ['Kết quả lượt này', s.outcome]])}`;
    }
  };

  /* Một tình huống cố ý sai làm rõ vì sao đích DMA phải được giữ ổn định. */
  const pinning = {
    title: 'DMA vẫn giữ địa chỉ F2 khi khung đổi chủ',
    prompt: 'F2 ban đầu là vùng đệm của An, F3 giữ trang cache sạch. Khi Bình cần khung, ta so cách có ghim với một đường cố ý bỏ bước bảo vệ.',
    selects: [['scenario', 'Cách xử lý', { pinned: 'Có ghim', unsafe: 'Không ghim · minh họa lỗi' }]],
    steps({ scenario }) {
      const s = { scenario, phase: 0, pin: false, pending: false, owners: ['An', 'Cache'], data: ['Dữ liệu cũ', 'Trang sạch'], wrong: false, target: null };
      const states = []; const add = (note) => states.push({ ...structuredClone(s), note });
      add('Chưa có DMA. F2 thuộc An; F3 có thể thu hồi vì nội dung sạch có bản đọc lại.');
      s.phase = 1; s.target = 2; s.pending = true; s.pin = scenario === 'pinned';
      add(s.pin ? 'Ghim F2 rồi giao DMA địa chỉ vật lý F2 làm đích. Trang phải được giữ trong lúc thiết bị còn phụ thuộc nó.' : 'Cố ý bỏ ghim nhưng vẫn giao DMA đích vật lý F2. Đây là đường làm sai dùng để quan sát hậu quả.');
      s.phase = 2;
      add('Bình cần một khung. Bộ thu hồi phải chọn ứng viên trong lúc DMA của An chưa xong.');
      s.phase = 3;
      if (s.pin) { s.owners[1] = 'Bình'; s.data[1] = 'Dữ liệu Bình'; add('F2 đang ghim nên bị bỏ qua. Thu hồi F3 sạch rồi cấp F3 cho Bình; địa chỉ đích DMA vẫn là F2.'); }
      else { s.owners[0] = 'Bình'; s.data[0] = 'Dữ liệu Bình'; add('Đường sai thu hồi F2 và giao nó cho Bình. Ánh xạ cũ của An không còn dùng F2, nhưng thiết bị đã nhận F2 từ trước.'); }
      s.phase = 4; s.data[0] = 'Ảnh của An'; s.wrong = s.owners[0] !== 'An';
      add(s.wrong ? 'DMA ghi vào F2 như đã được giao. F2 đang thuộc Bình nên dữ liệu Bình bị ghi đè bằng ảnh của An; thiết bị không tự biết ánh xạ đã đổi.' : 'DMA ghi ảnh An vào F2 vẫn thuộc An. Việc Bình dùng F3 không thay đổi đích của lần truyền này.');
      s.phase = 5; s.pending = false; s.pin = false;
      add(scenario === 'pinned' ? 'I/O hoàn tất, bỏ ghim tương ứng. F2 có thể được xét thu hồi về sau theo quy trình giữ nội dung và tham chiếu thông thường.' : 'I/O đã xong nhưng dữ liệu Bình đã bị ghi đè. Báo hoàn tất không sửa được lỗi đổi chủ khung trước đó.');
      return states;
    },
    render(s) {
      return `<svg class="teaching-svg mem-pin-diagram" viewBox="0 0 400 230" role="img" aria-label="Đích DMA F2 giữ nguyên dù chủ của khung thay đổi"><defs><marker id="mem-pin-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" class="arrowhead"/></marker></defs><rect x="105" y="10" width="190" height="44" rx="5" class="nd-soft"/><text x="200" y="37" text-anchor="middle">DMA · đích ${s.target === null ? 'chưa giao' : 'F2'}</text><path d="M200 54V76H100V96" class="${s.target === null ? 'ln-dash' : 'ln-acc'}" marker-end="url(#mem-pin-arrow)"/>${[0, 1].map((i) => `<rect x="${10 + i * 200}" y="100" width="180" height="80" rx="6" class="${i === 0 && s.wrong ? 'mem-pin-corrupt' : i === 0 ? 'nd-acc' : 'nd-ok'}"/><text x="${100 + i * 200}" y="127" text-anchor="middle">F${i + 2} · ${s.owners[i]}</text><text x="${100 + i * 200}" y="154" text-anchor="middle" class="annotation">${s.data[i]}</text>`).join('')}<text x="100" y="205" text-anchor="middle" class="annotation">${s.pin ? 'Đang ghim' : 'Không ghim'}</text></svg>${facts([['DMA còn đang thực hiện', s.pending ? 'Có' : 'Không'], ['Khung F2 đang ghim', s.pin ? 'Có' : 'Không'], ['Đích đã giao cho thiết bị', s.target === null ? 'Chưa có' : 'F2'], ['Đã ghi nhầm dữ liệu Bình', s.wrong ? 'Có · đường cố ý sai' : 'Không']])}`;
    }
  };

  const labs = { allocation, translation, fault, replacement, pageWalk, slab, matrix, pinning };
  document.querySelectorAll('[data-memory-lab]').forEach((root) => mount(root, labs[root.dataset.memoryLab]));
})();
