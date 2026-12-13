// Переключение вкладок
const pages = document.querySelectorAll('.page');
function showPage() {
  const id = ['games', 'gallery', 'about'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'games';
  pages.forEach(p => p.hidden = p.id !== id);
  document.querySelectorAll('nav a').forEach(a =>
    a.hash === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', showPage);
showPage();

// Просмотр фото в галерее
const viewer = document.getElementById('viewer');
document.querySelectorAll('.photo button').forEach(btn => btn.onclick = () => {
  const img = btn.querySelector('img');
  Object.assign(viewer.querySelector('img'), { src: img.src, alt: img.alt });
  viewer.showModal();
});
