// Save/load project management

const STORAGE_KEY = 'patchwork-projects';
const CURRENT_KEY = 'patchwork-current';

export function saveProject(name, gridData, paletteData) {
  const projects = getProjectList();
  const id = `project-${Date.now()}`;
  const project = {
    id,
    name,
    grid: gridData,
    palette: paletteData,
    savedAt: new Date().toISOString(),
  };

  projects.push(project);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  localStorage.setItem(CURRENT_KEY, id);
  return id;
}

export function updateProject(id, name, gridData, paletteData) {
  const projects = getProjectList();
  const idx = projects.findIndex(p => p.id === id);
  if (idx >= 0) {
    projects[idx] = {
      ...projects[idx],
      name,
      grid: gridData,
      palette: paletteData,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }
}

export function loadProject(id) {
  const projects = getProjectList();
  const project = projects.find(p => p.id === id);
  if (project) {
    localStorage.setItem(CURRENT_KEY, id);
  }
  return project;
}

export function deleteProject(id) {
  const projects = getProjectList().filter(p => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function getProjectList() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

export function getCurrentProjectId() {
  return localStorage.getItem(CURRENT_KEY);
}

// Export project as JSON file for sharing/backup
export function exportProjectFile(project) {
  const data = JSON.stringify(project, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name || 'quilt'}.patchwork.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// Import project from JSON file
export function importProjectFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.grid && data.palette) {
          resolve(data);
        } else {
          reject(new Error('Invalid project file'));
        }
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsText(file);
  });
}
