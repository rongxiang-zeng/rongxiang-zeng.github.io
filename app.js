const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#101723' : '#ffffff';
  theme.setAttribute('aria-pressed', String(dark));
}
setTheme(document.documentElement.dataset.theme === 'dark');
theme.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme !== 'dark');
  try { localStorage.setItem('theme', document.documentElement.dataset.theme); } catch {}
});

const menu = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
function setOpen(value) {
  menu.setAttribute('aria-expanded', String(value));
  navigation.classList.toggle('is-open', value);
}
document.addEventListener('click', e => {
  const opening = menu.contains(e.target) && !navigation.classList.contains('is-open');
  setOpen(opening);
  if (opening && e.detail === 0) navigation.querySelector('a').focus();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && navigation.classList.contains('is-open')) {
    setOpen(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!navigation.contains(e.target) && !menu.contains(e.target)) setOpen(false);
});
const sections = [...document.querySelectorAll('nav a,.contact-link')].map(link => [link,document.querySelector(link.hash)]);
function highlight() {
  const current = window.scrollY + innerHeight >= document.documentElement.scrollHeight-2
    ? sections.at(-1) : sections.findLast(([,s]) => s.getBoundingClientRect().top <= 130);
  for (const pair of sections) {
    if (pair===current) pair[0].setAttribute('aria-current','location');
    else pair[0].removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
window.addEventListener('load',highlight);

document.querySelectorAll('[data-modal]').forEach(button => {
  const dialog = document.getElementById(button.dataset.modal);
  const player = dialog.querySelector('.player');
  button.addEventListener('click', () => {
    if (player) {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/'+player.dataset.video+'?autoplay=1';
      iframe.title = player.dataset.videoTitle;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      player.replaceChildren(iframe);
    }
    dialog.showModal();
  });
  dialog.addEventListener('close', () => player?.replaceChildren());
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if(e.target === dialog) dialog.close();
  });
});
document.querySelectorAll('.copy-citation').forEach(button => {
  const label = button.querySelector('span');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.citation);
      document.getElementById('copy-status').textContent = 'Citation copied to clipboard.';
      label.textContent = 'Copied!';
      setTimeout(() => {label.textContent='Copy citation';},2000);
    } catch {
      const area = button.closest('article').querySelector('textarea') || document.createElement('textarea');
      area.readOnly = true;
      area.value = button.dataset.citation;
      area.setAttribute('aria-label','Select and copy citation');
      button.parentElement.after(area);
      area.select();
    }
  });
});


function filterGroup(buttonAttribute, itemsSelector, categoryAttribute, liveSelector, noun) {
  const buttons = document.querySelectorAll(`[${buttonAttribute}]`);
  const items = document.querySelectorAll(itemsSelector);
  const show = value => {
    let count = 0;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute(buttonAttribute) === value)));
    items.forEach(item => {
      item.hidden = value !== 'all' && item.getAttribute(categoryAttribute) !== value;
      if (!item.hidden) count++;
    });
    document.querySelector(liveSelector).textContent = `Showing ${count} ${count === 1 ? noun.slice(0,-1) : noun}`;
  };
  buttons.forEach(button => button.addEventListener('click', () => show(button.getAttribute(buttonAttribute))));
  return show;
}
const showResearch = filterGroup('data-research-filter', '.research-item', 'data-category', '#research-count', 'projects');
filterGroup('data-publication-filter', '.publication', 'data-kind', '#publication-count', 'publications');
function revealLinkedProject() {
  if (!location.hash.startsWith('#project-')) return;
  const project = document.getElementById(location.hash.slice(1));
  if (!project) return;
  showResearch('all');
  requestAnimationFrame(() => project.scrollIntoView({block:'start'}));
}
window.addEventListener('hashchange', revealLinkedProject);
revealLinkedProject();
(() => {
  const url = 'https://rongxiang-zeng.github.io/';
  const title = 'Rongxiang Zeng | Robot Learning, World Models & Spatial Intelligence';
  const dialog = document.getElementById('wechat-dialog');
  const trigger = document.getElementById('wechat-share');
  const status = document.getElementById('share-status');
  trigger.addEventListener('click', () => { dialog.querySelector('.dialog-share-status').textContent=''; dialog.showModal(); });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r=dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus());
  document.querySelectorAll('[data-copy-homepage]').forEach(button => button.addEventListener('click', async () => {
    const notice=dialog.open ? dialog.querySelector('.dialog-share-status') : status;
    try {
      await navigator.clipboard.writeText(url);
      notice.textContent='Link copied. Ready to share.';
    } catch {
      const input=dialog.open ? document.getElementById('wechat-url') : document.getElementById('share-fallback');
      input.hidden=false;input.focus();input.select();
      notice.textContent='Select and copy the homepage link.';
    }
  }));
  const native=document.getElementById('native-share');
  if (navigator.share) {
    native.hidden=false;
    native.addEventListener('click', async () => {
      try { await navigator.share({title,url}); }
      catch (error) { if (error.name !== 'AbortError') status.textContent='Use Copy link to share this page.'; }
    });
  }
})();
