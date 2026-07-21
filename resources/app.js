import { projectConfig } from './projects.js';

const elements = {
  grid: document.querySelector('#projectGrid'),
  count: document.querySelector('#projectCount'),
  sync: document.querySelector('#syncState'),
  year: document.querySelector('#year'),
};

elements.year.textContent = new Date().getFullYear();
renderProjects(projectConfig.selected);
syncGitHubMetadata();

function renderProjects(projects) {
  elements.count.textContent = `${String(projects.length).padStart(2, '0')} projects`;
  if (projects.length === 0) {
    elements.grid.innerHTML = '<p class="empty-state mono">No repositories selected.</p>';
    return;
  }
  elements.grid.innerHTML = projects.map((project, index) => projectCard(project, index)).join('');
}

function projectCard(project, index) {
  const repoUrl = `https://github.com/${encodeURIComponent(projectConfig.owner)}/${encodeURIComponent(project.repo)}`;
  const updated = formatDate(project.updatedAt);
  return `
    <article class="project-card${project.featured ? ' is-featured' : ''}" data-repo="${escapeHtml(project.repo)}">
      <div class="card-index mono">${String(index + 1).padStart(2, '0')}</div>
      <div class="card-copy">
        <p class="project-type mono">${escapeHtml(project.category || 'Repository')}</p>
        <h3>${escapeHtml(project.repo)}</h3>
        <p class="project-description">${escapeHtml(project.description || '这个仓库还没有填写项目简介。')}</p>
      </div>
      <div class="project-meta mono">
        <span><i class="language-dot" aria-hidden="true"></i><span data-field="language">${escapeHtml(project.language || 'Unspecified')}</span></span>
        <span data-field="updated">Updated ${updated}</span>
        <span data-field="stars">☆ ${Number(project.stars || 0)}</span>
      </div>
      <a class="project-link" href="${repoUrl}" target="_blank" rel="noreferrer" aria-label="在 GitHub 查看 ${escapeHtml(project.repo)}">
        <span>View repository</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>
      </a>
    </article>
  `;
}

async function syncGitHubMetadata() {
  const endpoint = `https://api.github.com/users/${encodeURIComponent(projectConfig.owner)}/repos?per_page=100&sort=updated&type=owner`;
  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`GitHub API ${response.status}`);
    const repos = await response.json();
    const lookup = new Map(repos.map((repo) => [repo.name, repo]));

    for (const project of projectConfig.selected) {
      const repo = lookup.get(project.repo);
      const card = elements.grid.querySelector(`[data-repo="${CSS.escape(project.repo)}"]`);
      if (!repo || !card) continue;
      const description = card.querySelector('.project-description');
      if (repo.description) description.textContent = repo.description;
      card.querySelector('[data-field="language"]').textContent = repo.language || project.language || 'Unspecified';
      card.querySelector('[data-field="updated"]').textContent = `Updated ${formatDate(repo.pushed_at)}`;
      card.querySelector('[data-field="stars"]').textContent = `☆ ${Number(repo.stargazers_count || 0)}`;
    }

    setSyncState('live', 'GitHub 信息已同步');
  } catch (error) {
    setSyncState('fallback', 'GitHub 暂不可用，正在显示本地快照');
    console.info('Repository metadata fallback is active.', error);
  }
}

function setSyncState(state, text) {
  elements.sync.dataset.state = state;
  elements.sync.querySelector('span').textContent = text;
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: 'short', day: '2-digit',
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  }[char]));
}
