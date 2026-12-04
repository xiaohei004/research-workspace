'use strict';

window.ProjectWorkspace = (() => {
  function statusLink(project) {
    return button(`${RWLang.pick("项目状态","Project status")} <span>${esc(RWLang.phase(project.phase) || RWLang.pick('未设置',"Not set"))}</span>`, 'project-status',
      `aria-label="${RWLang.pick("编辑项目状态","Edit status")}" title="${esc(project.status || RWLang.pick('编辑项目阶段与日期',"Edit stage and dates"))}"`, 'workspace-state');
  }

  function statusPanel(project) {
    return `<section class="overview-panel project-state-panel" aria-labelledby="project-state-title">
      <div class="task-section-head"><h3 id="project-state-title">${RWLang.pick("项目状态与摘要","Status and summary")}</h3>${button(RWLang.pick('编辑项目状态',"Edit status"),'project-status','','small')}</div>
      <dl class="overview-status-fields">
        <div><dt>${RWLang.pick("项目阶段","Stage")}</dt><dd data-project-field="phase">${esc(RWLang.phase(project.phase) || RWLang.pick('未设置',"Not set"))}</dd></div>
        <div><dt>${RWLang.pick("截止日期","Due date")}</dt><dd data-project-field="due">${esc(project.due || RWLang.pick('未设置',"Not set"))}</dd></div>
        <div><dt>${RWLang.pick("复查日期","Review date")}</dt><dd data-project-field="review">${esc(project.review || RWLang.pick('未设置',"Not set"))}</dd></div>
        <div class="overview-status-detail"><dt>${RWLang.pick("当前状态","Current status")}</dt><dd data-project-field="status">${esc(project.status || RWLang.pick('未填写',"Not entered"))}</dd></div>
      </dl>
      ${overviewText(RWLang.pick('项目摘要',"Project summary"),'summary',project.summary,RWLang.pick('概括项目当前进展…',"Summarize progress…"))}
    </section>`;
  }

  function overviewText(label, key, value, placeholder) {
    return `<label class="field overview-field">${label}<textarea data-bind="project.${key}" rows="2" placeholder="${placeholder}">${esc(value)}</textarea></label>`;
  }

  function milestoneRows(project) {
    return project.milestones.map((item, index) => {
      const id=esc(item.id);
      return `<li class="overview-milestone ${item.done?'milestone-completed':''}">
        <input aria-label="${RWLang.pick("完成里程碑","Complete milestone")} ${index+1}" type="checkbox" data-milestone-check="${id}" ${item.done?'checked':''}>
        <input aria-label="${RWLang.pick("里程碑","Milestones")} ${index+1}" type="text" data-milestone-text="${id}" value="${esc(item.text)}" placeholder="${RWLang.pick("填写里程碑…","Enter a milestone…")}" title="${esc(item.text)}">
        ${button('×','milestone-remove',`data-id="${id}" aria-label="${RWLang.pick("移除里程碑","Remove milestone")} ${index+1}"`,'small')}
      </li>`;
    }).join('') || RWLang.pick('<li class="task-empty">还没有里程碑。</li>',"<li class=\"task-empty\">No milestones yet.</li>");
  }

  function updateMilestones(project, rebuild=false) {
    const count=$('#overview-milestone-count');
    if (!count) return;
    const total=project.milestones.length;
    count.textContent=total ? `${project.milestones.filter(item=>item.done).length}/${total} ${RWLang.pick("已完成","Completed")}` : '';
    if (rebuild) $('#overview-milestones').innerHTML=milestoneRows(project);
  }

  function overviewHTML(project) {
    const tasks=project.tasks.filter(task=>!task.archived&&task.phase!=='已完成');
    return `<div class="project-overview">
      <header class="overview-titlebar task-section-head">
        <h2>${RWLang.pick("项目概览","Overview")}</h2><div class="toolbar">${button(RWLang.pick('＋ 新建任务',"+ New task"),'task-new','','primary')}${button(RWLang.pick('项目设置',"Project settings"),'project-settings','','small')}</div>
      </header>
      <div class="overview-panels">
        ${statusPanel(project)}
        <section class="overview-panel" aria-labelledby="overview-milestone-title">
          <div class="task-section-head">
            <h3 id="overview-milestone-title">${RWLang.pick("里程碑","Milestones")}</h3><small id="overview-milestone-count" aria-live="polite"></small>
            ${button(RWLang.pick('＋ 添加里程碑',"+ Add milestone"),'milestone-add','','small')}
          </div>
          <ul class="overview-scroll overview-milestones" id="overview-milestones">${milestoneRows(project)}</ul>
        </section>
        <section class="overview-panel overview-lower" aria-labelledby="overview-delivery-title">
          <div class="task-section-head"><h3 id="overview-delivery-title">${RWLang.pick("目标与交付","Goals and deliverables")}</h3><small>${RWLang.pick("自动保存","Autosaved")}</small></div>
          ${overviewText(RWLang.pick('项目目标',"Goal"),'goal',project.goal,RWLang.pick('写下项目想达成的结果…',"What should this project achieve?"))}
          ${overviewText(RWLang.pick('交付内容',"Deliverables"),'delivery',project.delivery,RWLang.pick('明确最终要交付什么…',"What will you deliver?"))}
        </section>
        <section class="overview-panel overview-lower" aria-labelledby="overview-tasks-title">
          <div class="task-section-head"><h3 id="overview-tasks-title">${RWLang.pick("继续工作","Resume work")}</h3></div>
          <ul class="overview-scroll overview-tasks">
            ${tasks.map(task=>`<li>
              <div class="overview-task-head">
                ${button(esc(task.name)+priorityBadge(task)+' <span aria-hidden="true">→</span>','task',`data-id="${esc(task.id)}"`,'overview-task-link')}
                <small>${esc(RWLang.phase(task.phase))}</small>
              </div>
              ${task.summary?`<p><small>${RWLang.pick("摘要","Summary")}</small> ${esc(task.summary)}</p>`:''}
              <p><small>${RWLang.pick("下一步","Next step")}</small> ${esc(TaskWorkspace.nextStep(task))}</p>
              ${task.due?`<small>${RWLang.pick("截止","Due")} ${esc(task.due)}</small>`:''} ${badges(task)}
            </li>`).join('') || RWLang.pick('<li class="task-empty">暂无待继续的任务。</li>',"<li class=\"task-empty\">No open tasks.</li>")}
          </ul>
        </section>
      </div>
    </div>`;
  }

  function editProject(project, full) {
    const before = full ? mInput(RWLang.pick('名称',"Name"),'name',project.name,'text',true) + mInput(RWLang.pick('领域关键词',"Domain tags"),'domain',project.domain) : '';
    const after = full ? `<label class="check"><input type="checkbox" name="archived" ${project.archived?'checked':''}>${RWLang.pick("归档项目（保留全部文件与记录）","Archive project (keep files and records)")}</label>` : '';
    const fields = ['phase','status','due','review'];
    if (full) fields.push('name','domain');
    modal(full ? RWLang.pick('项目设置',"Project settings") : RWLang.pick('编辑项目状态',"Edit status"), `${before}
      <div class="two"><label class="field">${RWLang.pick("项目阶段","Stage")}<select name="phase">${phaseOptions(project.phase)}</select></label>${mInput(RWLang.pick('当前状态',"Current status"),'status',project.status)}</div>
      <div class="two">${mInput(RWLang.pick('截止日期',"Due date"),'due',project.due,'date')}${mInput(RWLang.pick('复查日期',"Review date"),'review',project.review,'date')}</div>${after}`,
      values => {
        for (const field of fields) project[field] = String(values.get(field) || '').trim();
        project.completed = project.phase === '已完成' ? (project.completed || day()) : null;
        if (full) project.archived = values.has('archived');
        changed();
        if (full) {
          render();
        } else {
          $('.workspace-state span').textContent = RWLang.phase(project.phase) || RWLang.pick('未设置',"Not set");
          $('.workspace-state').title = project.status || RWLang.pick('编辑项目阶段与日期',"Edit stage and dates");
          $('.workspace-badges').innerHTML = badges(project);
          document.querySelectorAll('[data-project-field]').forEach(field => {
            field.textContent = (field.dataset.projectField==="phase"?RWLang.phase(project.phase):project[field.dataset.projectField]) || (field.dataset.projectField === 'status' ? RWLang.pick('未填写',"Not entered") : RWLang.pick('未设置',"Not set"));
          });
          renderProjectSwitcher();
        }
      });
  }

  function taskRow(project, task) {
    const attrs = `data-pid="${esc(project.id)}" data-tid="${esc(task.id)}"`;
    return `<article class="board-task">
      <div class="board-task-head">
        ${button(esc(task.name)+priorityBadge(task),'enter-task',attrs,'board-task-name')}
        <div class="board-task-meta">
          <small>${esc(RWLang.phase(task.phase))}</small>
          ${task.due ? `<small>${RWLang.pick("截止","Due")} ${esc(task.due)}</small>` : ''}
          ${task.review ? `<small>${RWLang.pick("复查","Review")} ${esc(task.review)}</small>` : ''}
          ${badges(task)}
        </div>
        ${button(RWLang.pick('记录进展',"Log progress"),'quick-progress',attrs,'board-task-record')}
      </div>
      <dl class="board-task-fields">
        <div><dt>${RWLang.pick("当前状态","Current status")}</dt><dd>${esc(task.currentStatus || task.summary || RWLang.pick('未填写',"Not entered"))}</dd></div>
        <div><dt>${RWLang.pick("下一步","Next step")}</dt><dd>${esc(TaskWorkspace.nextStep(task))}</dd></div>
      </dl>
    </article>`;
  }

  function boardProjects(projects) {
    return projects.map(project => {
      const id = esc(project.id);
      const active = project.tasks.filter(task => !task.archived && task.phase !== '已完成');
      const complete = project.tasks.filter(task => task.phase === '已完成');
      const matches = `${project.name} ${project.domain || ''}`.toLowerCase().includes(boardQuery.toLowerCase());
      return `<details class="project" data-project-details="${id}" ${state.ui.closedProjects.includes(project.id) ? '' : 'open'} ${matches ? '' : 'hidden'}>
        <summary>
          <span class="project-title">${esc(project.name)}${projectPriorityBadge(project)}</span>
          <small>${esc(project.domain || RWLang.pick('未设领域',"No tags"))}</small>
          <small class="board-project-state">${[RWLang.phase(project.phase), project.status].filter(Boolean).map(esc).join(' · ')}</small>
          <span>${badges(project)}</span>
          ${button(RWLang.pick('进入项目 →',"Open project →"),'enter',`data-pid="${id}"`,'enter')}
        </summary>
        <div class="project-body">
          ${project.summary ? `<p class="project-summary">${esc(project.summary)}</p>` : ''}
          <div class="board-task-list">${active.map(task=>taskRow(project,task)).join('') || RWLang.pick('<small>暂无正在进行的任务</small>',"<small>No active tasks</small>")}</div>
          ${complete.length ? `<details class="board-complete"><summary class="small">${RWLang.pick("已完成任务","Completed tasks")}</summary>${complete.map(task=>button(esc(task.name)+priorityBadge(task),'enter-task',`data-pid="${id}" data-tid="${esc(task.id)}"`,'small')).join('')}</details>` : ''}
        </div>
      </details>`;
    }).join('') || empty(RWLang.pick('创建第一个项目，选择主文件夹后即可开始。',"Create your first project and choose a main folder."));
  }

  return {statusLink,overviewHTML,updateMilestones,editProject,boardProjects};
})();
