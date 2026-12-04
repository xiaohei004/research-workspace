'use strict';

// Task panes are mounted together. Scroll and draft controls belong to the task,
// including when the outer editor is rebuilt after a project or AI update.
window.TaskWorkspace = (() => {
  const views = new Map();
  let referenceEditor = null;
  const keyFor = (project, task) => `${project.id}:${task.id}`;
  const nextStep = task => task.steps.find(step => !step.done)?.text || (task.steps.length && task.steps.every(step => step.done) ? RWLang.pick('行动步骤已全部完成',"All steps complete") : RWLang.pick('未设置下一步',"No next step"));

  function capture() {
    const pane = $('.task-workspace');
    if (!pane) return false;
    const key = pane.dataset.taskKey;
    const offset = {
      progress: pane.querySelector('.task-progress-scroll').scrollTop,
      note: pane.querySelector('[data-bind="task.notes"]').scrollTop
    };
    views.delete(key);
    views.set(key, {
      ...offset,
      draftOpen: !pane.querySelector('.task-draft').hidden,
      planOpen: pane.querySelector('.task-plan').open,
      syncSummary: pane.querySelector('#sync-summary').checked
    });
    if (views.size > 100) views.delete(views.keys().next().value);
    const saved = state.ui.taskPaneScroll;
    const prior = saved?.[key];
    if ((prior?.progress || 0) === offset.progress && (prior?.note || 0) === offset.note) return false;
    const entries = Object.entries(saved || {}).filter(([id]) => id !== key);
    if (offset.progress || offset.note) entries.push([key, offset]);
    state.ui.taskPaneScroll = Object.fromEntries(entries.slice(-100));
    return true;
  }

  function restore(project, task) {
    const key = keyFor(project, task);
    const saved = views.get(key) || state.ui.taskPaneScroll?.[key];
    if (!saved) return;
    $('.task-progress-scroll').scrollTop = Number(saved.progress) || 0;
    $('[data-bind="task.notes"]').scrollTop = Number(saved.note) || 0;
  }

  function stepsHTML(task) {
    if (!task.steps.length) return RWLang.pick('<li class="task-empty">还没有行动步骤。</li>',"<li class=\"task-empty\">No steps yet.</li>");
    return task.steps.map((step, index) => {
      const id = esc(step.id), label = index + 1;
      return `<li class="task-step ${step.done ? 'step-completed' : ''}">
        <div class="task-step-line">
          <input type="checkbox" data-step-check="${id}" aria-label="${RWLang.pick("完成步骤","Complete step")} ${label}" ${step.done ? 'checked' : ''}>
          <input type="text" aria-label="${RWLang.pick("步骤","Step")} ${label} ${RWLang.pick("内容","Content")}" data-step-text="${id}" value="${esc(step.text)}" title="${esc(step.text)}" placeholder="${RWLang.pick("填写步骤内容…","Enter a step…")}">
        </div>
        <details class="step-options">
          <summary aria-label="${RWLang.pick("步骤","Step")} ${label} ${RWLang.pick("日期与排序","Date and order")}">${step.date ? esc(step.date) + ' · ' : ''}${RWLang.pick("日期与排序","Date and order")}</summary>
          <div class="step-options-tools">
            <input type="date" aria-label="${RWLang.pick("步骤","Step")} ${label} ${RWLang.pick("日期","Date")}" data-step-date="${id}" value="${esc(step.date || '')}">
            ${button('↑','step-up',`data-id="${id}" aria-label="${RWLang.pick("上移步骤","Move up")}" ${index===0?'disabled':''}`)}
            ${button('↓','step-down',`data-id="${id}" aria-label="${RWLang.pick("下移步骤","Move down")}" ${index===task.steps.length-1?'disabled':''}`)}
            ${button('×','step-remove',`data-id="${id}" aria-label="${RWLang.pick("移除步骤","Remove step")}"`)}
          </div>
        </details>
      </li>`;
    }).join('');
  }

  function count(task) {
    return task.steps.length ? `${task.steps.filter(step => step.done).length}/${task.steps.length} · ${percent(task)}%` : '';
  }

  function syncSteps(task, rebuild = false) {
    if (rebuild) $('#task-steps-list').innerHTML = stepsHTML(task);
    $('#task-step-count').textContent = count(task);
    $('[data-next-step]').textContent = nextStep(task);
  }

  function logsHTML(task) {
    return task.logs.map(log => `<article class="log"><small>${esc(log.date)}${log.time ? ' · ' + esc(log.time) : ''}</small><p>${esc(log.text)}</p></article>`).join('') || RWLang.pick('<p class="task-empty">还没有进展记录。</p>',"<p class=\"task-empty\">No progress yet.</p>");
  }

  function setDraftOpen(open) {
    const trigger = $('[data-action="record-open"]');
    $('.task-draft').hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      $('.task-progress-scroll').scrollTop = 0;
      referenceEditor = $('[data-bind="task.draft"]');
      referenceEditor.focus({preventScroll:true});
    } else {
      trigger.focus({preventScroll:true});
    }
  }

  function savedLog(task) {
    $('#task-progress-list').innerHTML = logsHTML(task);
    $('[data-bind="task.draft"]').value = '';
    $('#sync-summary').checked = false;
    $('.task-progress-scroll').scrollTop = 0;
    setDraftOpen(false);
  }

  function refreshReferences(text) {
    const panel = $('#task-note-references');
    if (!panel) return;
    const links = referenceHTML(text);
    if (panel.innerHTML !== links) panel.innerHTML = links;
    panel.hidden = !links;
  }

  document.addEventListener('focusin', event => {
    if (event.target.matches?.('[data-bind="task.notes"],[data-bind="task.draft"]')) referenceEditor = event.target;
  });

  function referenceTarget() {
    if (referenceEditor?.isConnected && !referenceEditor.closest('[hidden]')) return referenceEditor;
    $('.legacy-note').open=true;return $('[data-bind="task.notes"]');
  }

  function metaHTML(task) {
    return `<span><i aria-hidden="true"></i>${esc(RWLang.phase(task.phase))}</span>${priorityBadge(task)}
      ${task.due ? `<span>${RWLang.pick("截止","Due")} ${esc(task.due)}</span>` : ''}
      ${task.review ? `<span>${RWLang.pick("复查","Review")} ${esc(task.review)}</span>` : ''}
      ${badges(task)}`;
  }

  function syncMeta(task) {
    $('.task-meta').innerHTML = metaHTML(task);
  }

  function taskHTML(project, task) {
    const key = keyFor(project, task);
    const view = views.get(key);
    const draftOpen = view?.draftOpen ?? Boolean(task.draft?.trim());
    const references = referenceHTML(task.notes);
    return `<div class="task-workspace" data-task-key="${esc(key)}">
      <header class="task-titlebar">
        <div class="task-kicker">${RWLang.pick("任务","Task")}${project.domain ? ' · ' + esc(project.domain) : ''}</div>
        <h2>${esc(task.name)}</h2>
        <div class="task-meta">${metaHTML(task)} ${button(RWLang.pick('＋ 加入日程',"+ Schedule"),'plan-task','','small')}</div>
        <details class="task-plan" ${view?.planOpen ? 'open' : ''}>
          <summary>${RWLang.pick("任务安排","Task details")}</summary>
          <div class="task-plan-fields">
            <div class="toolbar">
              <label class="task-select">${RWLang.pick("任务优先级","Priority")}<select data-bind="task.priority" aria-label="${RWLang.pick("任务优先级","Priority")}">${priorityOptions(task)}</select></label>
              <label class="task-select">${RWLang.pick("任务阶段","Stage")}<select data-bind="task.phase" aria-label="${RWLang.pick("任务阶段","Stage")}">${phaseOptions(task.phase)}</select></label>
              ${button(RWLang.pick('任务设置',"Task settings"),'task-settings','','small')}
            </div>
            <div class="two">${field(RWLang.pick('截止日期',"Due date"),'due',task.due,'date','task')}${field(RWLang.pick('复查日期',"Review date"),'review',task.review,'date','task')}</div>
            ${area(RWLang.pick('当前摘要',"Summary"),'summary',task.summary,'task')}
            ${area(RWLang.pick('完成标准',"Definition of done"),'criteria',task.criteria,'task')}
          </div>
        </details>
      </header>
      <div class="task-panels">
        <section class="task-panel task-now" aria-label="${RWLang.pick("当前状态与下一步","Status and next step")}">
          <div class="task-current">
            <h3><label for="task-current-status">${RWLang.pick("当前状态","Current status")}</label></h3>
            <textarea id="task-current-status" data-bind="task.currentStatus" rows="2" placeholder="${RWLang.pick("填写任务当前状态…","Describe the current status…")}">${esc(task.currentStatus)}</textarea>
          </div>
          <div class="task-next"><h3><span aria-hidden="true">→</span> ${RWLang.pick("下一步","Next step")}</h3><p data-next-step>${esc(nextStep(task))}</p></div>
        </section>
        <section class="task-panel task-steps" aria-labelledby="task-steps-title">
          <div class="task-section-head">
            <h3 id="task-steps-title">${RWLang.pick("行动步骤","Action steps")}</h3><small id="task-step-count" aria-live="polite">${count(task)}</small>
            ${button(RWLang.pick('＋ 添加步骤',"+ Add step"),'step-add','','small')}
          </div>
          <ul id="task-steps-list" class="task-steps-list">${stepsHTML(task)}</ul>
        </section>
        <section class="task-panel task-lower task-progress" aria-labelledby="task-progress-title">
          <div class="task-section-head">
            <h3 id="task-progress-title">${RWLang.pick("进展记录","Progress log")}</h3>
            ${button(RWLang.pick('＋ 记录进展',"+ Log progress"),'record-open',`aria-controls="task-draft" aria-expanded="${draftOpen}"`,'primary')}
          </div>
          <div class="task-progress-scroll" role="region" aria-label="${RWLang.pick("历史进展","Past updates")}" tabindex="0">
            <div id="task-draft" class="task-draft" ${draftOpen ? '' : 'hidden'}>
              <textarea data-bind="task.draft" data-format aria-label="${RWLang.pick("本次进展","Progress update")}" placeholder="${RWLang.pick("本次完成、详细进展和后续工作…","What changed and what comes next? ")}">${esc(task.draft)}</textarea>
              <label class="check"><input id="sync-summary" type="checkbox" ${view?.syncSummary ? 'checked' : ''}>${RWLang.pick("同步到当前摘要","Also update summary")}</label>
              <div class="task-draft-actions">${button(RWLang.pick('收起',"Collapse"),'record-close')}${button(RWLang.pick('保存进展',"Save update"),'log-save','','primary')}</div>
            </div>
            <div id="task-progress-list">${logsHTML(task)}</div>
          </div>
        </section>
        <details class="legacy-note"><summary>${RWLang.pick("任务补充笔记与文件引用","Task notes and file links")}</summary><section class="task-panel task-lower task-notes" aria-labelledby="task-notes-title">
          <div class="task-section-head"><h3 id="task-notes-title">${RWLang.pick("工作笔记","Notes")}</h3><small>${RWLang.pick("自动保存","Autosaved")}</small></div>
          <textarea class="task-note-body" data-bind="task.notes" data-format aria-label="${RWLang.pick("工作笔记正文","Note text")}" placeholder="${RWLang.pick("自由记录思路、实验过程与分析…","Record ideas, experiments and analysis…")}">${esc(task.notes)}</textarea>
          <div id="task-note-references" ${references ? '' : 'hidden'}>${references}</div>
        </section></details>
      </div>
    </div>`;
  }

  return {capture, restore, nextStep, syncSteps, syncMeta, setDraftOpen, savedLog, refreshReferences, referenceTarget, taskHTML};
})();
