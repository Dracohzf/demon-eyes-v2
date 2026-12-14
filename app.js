const API_BASE = 'https://api.github.com';
const dashboard = document.getElementById('dashboard');
const fetchBtn = document.getElementById('fetch-btn');
const repoInput = document.getElementById('repo-input');

// Token opcional (aumente de 60 para 5000 requests/hora)
const GITHUB_TOKEN = ''; // Cole seu token aqui se tiver

function getHeaders() {
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'GitHub-Dashboard'
  };
  if (GITHUB_TOKEN) {
    headers['Authorization'] = `token ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchGitHubData(endpoint) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: getHeaders()
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

function createCard(title, contentHTML, id = null) {
  return `
    <div class="card" ${id ? `id="${id}"` : ''}>
      <h2>${title}</h2>
      <div class="card-content">${contentHTML}</div>
    </div>
  `;
}

function renderDashboard(repo, owner, contributors, languages, issues, commits) {
  const topContributors = contributors.slice(0, 10).map(c => `
    <img 
      src="${c.avatar_url}" 
      alt="${c.login}" 
      class="contributor-avatar" 
      title="${c.login} (${c.contributions} contribuições)"
    />
  `).join('');

  const langBars = Object.entries(languages).map(([lang, bytes]) => {
    const total = Object.values(languages).reduce((a, b) => a + b, 0);
    const percent = ((bytes / total) * 100).toFixed(1);
    const color = getLanguageColor(lang);
    return `
      <div class="stat">
        <span class="stat-label">${lang}</span>
        <span class="stat-value">${percent}%</span>
      </div>
    `;
  }).join('');

  const recentCommits = commits.slice(0, 5).map(c => `
    <div class="stat">
      <span class="stat-label">${c.commit.author.name}</span>
      <span class="stat-value" title="${c.commit.message}">${c.commit.message.substring(0, 40)}...</span>
    </div>
  `).join('');

  const issuesSummary = `
    <div class="stat">
      <span class="stat-label">Abertas</span>
      <span class="stat-value">${issues.open_count}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Fechadas</span>
      <span class="stat-value">${issues.closed_count}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Total</span>
      <span class="stat-value">${issues.open_count + issues.closed_count}</span>
    </div>
  `;

  const repoStats = `
    <div class="stat">
      <span class="stat-label">Estrelas</span>
      <span class="stat-value">⭐ ${repo.stargazers_count.toLocaleString()}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Forks</span>
      <span class="stat-value">🍴 ${repo.forks_count.toLocaleString()}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Watchers</span>
      <span class="stat-value">👀 ${repo.subscribers_count.toLocaleString()}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Open Issues</span>
      <span class="stat-value">🐛 ${repo.open_issues_count}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Licença</span>
      <span class="stat-value">${repo.license?.spdx_id || 'N/A'}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Criado em</span>
      <span class="stat-value">${new Date(repo.created_at).toLocaleDateString('pt-BR')}</span>
    </div>
    <div class="stat">
      <span class="stat-label">Última Atualização</span>
      <span class="stat-value">${new Date(repo.pushed_at).toLocaleDateString('pt-BR')}</span>
    </div>
  `;

  const ownerCard = `
    <div class="owner-info">
      <img src="${owner.avatar_url}" alt="${owner.login}" />
      <div>
        <a href="https://github.com/${owner.login}">@${owner.login}</a>
        <p>${owner.type === 'Organization' ? 'Organização' : 'Usuário'} • ${owner.public_repos} repositórios</p>
      </div>
    </div>
  `;

  dashboard.innerHTML = `
    ${createCard('📊 Estatísticas do Repositório', repoStats)}
    ${createCard('👤 Dono', ownerCard)}
    ${createCard('👥 Top Contribuidores', `<div class="contributors-list">${topContributors}</div>`)}
    ${createCard('🗣️ Linguagens', langBars)}
    ${createCard('🐛 Issues', issuesSummary)}
    ${createCard('📝 Últimos Commits', recentCommits)}
  `;
}

function getLanguageColor(lang) {
  const colors = {
    'JavaScript': '#f1e05a',
    'TypeScript': '#3178c6',
    'Python': '#3572A5',
    'Java': '#b07219',
    'Go': '#00ADD8',
    'Rust': '#dea584',
    'C++': '#f34b7d',
    'C': '#555555',
    'Ruby': '#701516',
    'PHP': '#4F5D95',
    'CSS': '#563d7c',
    'HTML': '#e34c26',
    'Shell': '#89e051',
    'Dockerfile': '#384d54',
    'Jupyter Notebook': '#DA5B0B'
  };
  return colors[lang] || '#8b949e';
}

async function loadDashboard(repoName) {
  if (!repoName.trim()) {
    dashboard.innerHTML = '<p class="error">Por favor, insira um nome de repositório (ex: facebook/react)</p>';
    return;
  }

  dashboard.innerHTML = '<p class="loading">Carregando dados do repositório...</p>';

  try {
    // 1. Buscar repositório
    const repo = await fetchGitHubData(`/repos/${repoName}`);
    
    // 2. Buscar dono
    const owner = await fetchGitHubData(`/repos/${repoName}/owner`);
    
    // 3. Buscar contribuidores
    const contributors = await fetchGitHubData(`/repos/${repoName}/contributors?per_page=10`);
    
    // 4. Buscar linguagens
    const languages = await fetchGitHubData(`/repos/${repoName}/languages`);
    
    // 5. Buscar issues (open + closed)
    const [openIssues, closedIssues] = await Promise.all([
      fetchGitHubData(`/repos/${repoName}/issues?state=open&per_page=1`),
      fetchGitHubData(`/repos/${repoName}/issues?state=closed&per_page=1`)
    ]);
    
    // Usar a header Link para obter o total
    const issues = {
      open_count: openIssues.length, // Simplificado, ver abaixo
      closed_count: closedIssues.length
    };
    
    // Melhor: usar a API de search para contagem exata
    const issuesCount = await fetchGitHubData(`/search/issues?q=repo:${repoName}&per_page=1`);
    issues.open_count = issuesCount.total_count;
    
    // 6. Buscar últimos commits
    const commits = await fetchGitHubData(`/repos/${repoName}/commits?per_page=5`);
    
    // Renderizar
    renderDashboard(repo, owner, contributors, languages, issues, commits);
    
  } catch (error) {
    dashboard.innerHTML = `
      <p class="error">
        ❌ Erro ao carregar dados: ${error.message}<br>
        Verifique se o repositório existe e se você não excedeu o rate limit.
      </p>
    `;
  }
}

// Event Listeners
fetchBtn.addEventListener('click', () => {
  loadDashboard(repoInput.value);
});

repoInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    loadDashboard(repoInput.value);
  }
});

// Carregar repositório padrão ao abrir
loadDashboard(repoInput.value);
