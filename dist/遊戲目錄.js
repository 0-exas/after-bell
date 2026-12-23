(() => {
  'use strict';
  const { games: local, drawGame } = window.GameArchive;
  const { createApp, nextTick } = Vue;
  createApp({
    data: () => ({ games: local, selected: null }),
    async mounted() {
      if (location.protocol === 'file:') return;
      try {
        const response = await fetch('/api/games', { signal: AbortSignal.timeout(4000) });
        if (!response.ok) return;
        const list = await response.json();
        if (!Array.isArray(list) || !list.length || new Set(list.map(g => g.key)).size !== list.length ||
            !list.every(g => g && ['key','title','english','tag','edition','controls','origin','appeal'].every(k => typeof g[k] === 'string') && Number.isInteger(g.year))) return;
        this.games = list;
        await nextTick();
        window.ScrollTrigger?.refresh();
      } catch { /* 靜態預覽或離線時繼續使用本機資料。 */ }
    },
    methods: {
      preview(canvas, game) {
        if (!canvas || canvas.dataset.game === game.key) return;
        const index = local.findIndex(item => item.key === game.key);
        canvas.dataset.game = game.key;
        if (index >= 0) drawGame(canvas, index, 1.6);
      },
      async show(game) {
        this.selected = game;
        await nextTick();
        this.$refs.details.showModal();
      },
      goBack: HomeScroll.backToTop
    }
  }).mount('#archive');
})();
