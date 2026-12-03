const navigation = document.querySelector('#site-nav');
const navToggle = document.querySelector('.nav-toggle');
const narrowScreen = window.matchMedia('(max-width: 44rem)');

function setMenuOpen(open) {
  navToggle.setAttribute('aria-expanded', String(open));
  navigation.hidden = narrowScreen.matches && !open;
}

function adaptNavigation() {
  navToggle.hidden = !narrowScreen.matches;
  setMenuOpen(false);
}

navToggle.addEventListener('click', () => {
  setMenuOpen(navToggle.getAttribute('aria-expanded') === 'false');
});

navigation.addEventListener('click', event => {
  if (narrowScreen.matches && event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    navToggle.focus();
  }
});

narrowScreen.addEventListener('change', adaptNavigation);
adaptNavigation();

const filters = document.querySelector('.filters');
const filterButtons = filters.querySelectorAll('button');
const menuItems = document.querySelectorAll('#menu-items > li');
const filterStatus = document.querySelector('#filter-status');

filters.hidden = false;
filters.addEventListener('click', event => {
  const selected = event.target.closest('button[data-filter]');
  if (!selected) return;

  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button === selected));
  }

  let count = 0;
  for (const item of menuItems) {
    item.hidden = selected.dataset.filter !== 'all' && selected.dataset.filter !== item.dataset.category;
    if (!item.hidden) count++;
  }
  filterStatus.textContent = count + (count === 1 ? ' menu item shown.' : ' menu items shown.');
});
