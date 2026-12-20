// Phones: the "See all" buttons (src/components/SeeAll.astro) open and close their list.
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-see-all]'), box = b?.closest<HTMLElement>('[data-more-box]'); if (!b || !box) return;
  const open = box.classList.toggle('open');
  b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Show less' : b.dataset.label!;
  if (!open) b.scrollIntoView({ block: 'center', behavior: 'instant' }); // closing a long list: stay beside the button
});
