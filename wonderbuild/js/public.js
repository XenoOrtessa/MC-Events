(async () => {
  try {
    const [newsResponse, contentResponse] = await Promise.all([fetch('/api/public/news'), fetch('/api/public/content')]);
    if (contentResponse.ok) {
      const content = await contentResponse.json();
      for (const key of ['heroTitle','nextEventTitle','nextEventText']) { const el = document.getElementById(key); if (el && content[key]) el.textContent = content[key]; }
      if (content.announcement) {
        const banner = document.createElement('div'); banner.className = 'max-w-7xl mx-auto px-6 pt-24';
        const box = document.createElement('div'); box.className = 'rounded-xl border border-[#f5c542]/30 bg-[#f5c542]/10 p-4 text-center text-[#f5c542]'; box.textContent = content.announcement; banner.append(box);
        const header = document.querySelector('header'); if (header) header.before(banner);
      }
    }
    if (newsResponse.ok) {
      const items = await newsResponse.json(); const container = document.getElementById('newsContainer');
      if (container) {
        container.replaceChildren();
        if (!items.length) { container.textContent = 'Aktuell gibt es keine veröffentlichten News.'; container.className += ' text-center text-white/40 py-10'; }
        items.forEach(item => {
          const article = document.createElement('article'); article.className = 'card';
          const meta = document.createElement('div'); meta.className = 'flex items-center gap-3 mb-4 text-sm text-white/40';
          const category = document.createElement('span'); category.className = 'text-[#f5c542] font-medium'; category.textContent = item.category;
          const dot = document.createElement('span'); dot.textContent = '•'; const date = document.createElement('time'); date.textContent = item.date; meta.append(category,dot,date);
          const title = document.createElement('h2'); title.className = 'text-2xl font-bold mb-3'; title.textContent = item.title;
          const body = document.createElement('p'); body.className = 'text-white/60 leading-relaxed whitespace-pre-wrap'; body.textContent = item.text;
          article.append(meta,title,body); container.append(article);
        });
      }
    }
  } catch (error) { console.error('WonderBuild Inhalte konnten nicht geladen werden:', error); }
})();
