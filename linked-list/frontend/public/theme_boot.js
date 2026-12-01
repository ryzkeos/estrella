try {
  var saved = localStorage.getItem('fd_theme');
  document.documentElement.dataset.theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
} catch (error) {
  document.documentElement.dataset.theme = 'dark';
}
