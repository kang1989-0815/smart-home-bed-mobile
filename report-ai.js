import { WmNavBar, escapeField as esc } from './mobile-form.js?v=20261211-navigation-refresh';

const examples = {
  a1: {
    summary: '本次静息心电图为窦性心律，心率约 72 次/分，报告未见明显异常。',
    findings: '报告记录的 P-R 间期约 0.16 秒，QRS 时限约 0.09 秒，未描述明显 ST 段改变。',
    context: '静息心电图只反映记录时段，需结合症状和既往检查阅读。',
    followup: '如有反复心悸或胸闷，报告建议结合病史与临床评估，必要时行动态心电图。',
    treatment: '原报告未列出用药或治疗方案。'
  },
  a2: {
    summary: '报告所见肝、胆囊、脾及双肾未见明确异常声像。',
    findings: '胰腺部分区域受肠气干扰，观察受限。',
    context: '超声结论需结合症状、体征和其他检查一起阅读。',
    followup: '原报告建议持续腹痛、黄疸或其他不适时，由临床医生进一步评估。',
    treatment: '原报告未列出用药或治疗方案。'
  },
  a3: {
    summary: '演示报告中列出的白细胞、血红蛋白和血小板结果均在所示参考区间内。',
    findings: '白细胞 6.2 ×10⁹/L，血红蛋白 132 g/L，血小板 220 ×10⁹/L。',
    context: '参考区间应以本次检验报告为准，需结合症状及既往结果。',
    followup: '是否复查及复查时间由临床医生结合就诊情况判断。',
    treatment: '本次检验结果未提供治疗或用药信息。'
  }
};
const sections = [
  ['异常项及临床意义', 'findings', '要点'],
  ['可能相关方向', 'context', '质控'],
  ['进一步检查与复诊建议', 'followup', '复查']
];

function renderInterpretation(report) {
  const points = sections.map(([title, field, label]) => ({
    title, label,
    content: report[field]
  }));
  const tag = label => `<span class="pd-ai-tag" data-kind="${label}">${label}</span>`;
  const detail = points.map(({ title, label, content }) => `
    <section class="record-card">
      <h3>${title}</h3><p>${tag(label)}${esc(content)}</p>
    </section>`).join('');
  return `
    <section class="record-card">
      <h3>重点速览</h3>
      <ul class="pd-ai-highlights">${points.map(({ label, content }) => `
        <li>${tag(label)}${esc(content)}</li>`).join('')}
      </ul>
    </section>
    <section class="record-card"><h3>总体结论</h3><p>${esc(report.summary)}</p></section>
    ${detail}
    <section class="record-card">
      <h3>治疗与用药方向</h3><p>${esc(report.treatment)}</p>
    </section>
    <p class="pd-ai-note">解读内容供医生参考，临床判断应结合原报告与诊疗信息。</p>`;
}

const runs = new Map();

export function openReportAI(trigger, report, patient) {
  const example = examples[report.id];
  if (!example) return;
  const key = JSON.stringify([patient.id || patient.number || patient.name, report.id]);
  const dialog = document.createElement('dialog');
  dialog.className = 'pd-report-popup pd-ai-popup';
  dialog.setAttribute('aria-label', 'AI 报告解读');
  dialog.innerHTML = `${WmNavBar({title:'AI 报告解读',backAttribute:'data-ai-close',backLabel:'返回报告详情',rightText:'医生版'})}
  <div class="pd-workspace">
    <div class="pd-ai-title-row">
      <h3>${esc(report.name)}</h3>
      <button class="outline-button" type="button" data-ai-retry disabled>重新解读</button>
    </div>
    <div data-ai-result aria-live="polite"></div>
  </div>`;
  const result = dialog.querySelector('[data-ai-result]');
  function render() {
    const run = runs.get(key);
    if (!dialog.open || !dialog.isConnected) return;
    dialog.querySelector('[data-ai-retry]').disabled = !run.result;
    if (!run.result) {
      result.innerHTML = '<div class="record-card" role="status" data-component="WmLoading"><strong>正在解读报告…</strong><p>关闭弹窗后会继续处理，可再次打开查看。</p></div>';
      return;
    }
    result.innerHTML = renderInterpretation(run.result);
  }

  function start() {
    const run = { result: null };
    runs.set(key, run);
    run.done = new Promise(resolve => setTimeout(() => {
      run.result = example;
      resolve();
    }, 600));
    run.done.then(render);
    render();
  }

  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-ai-close]')) dialog.close();
    if (event.target.closest('[data-ai-retry]')) start();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger.isConnected) trigger.focus();
  }, { once: true });
  trigger.closest('#pd-report-popup').append(dialog);
  dialog.showModal();
  const current = runs.get(key);
  if (current) {
    current.done.then(render);
    render();
  } else {
    start();
  }
}
