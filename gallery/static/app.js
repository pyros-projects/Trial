'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const escape = value =>
    String(value ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const score = value => (value == null ? '—' : Number(value).toFixed(1));
  const bytes = value =>
    value == null
      ? 'Unknown'
      : value < 1024
        ? `${value} B`
        : value < 1048576
          ? `${(value / 1024).toFixed(1)} KiB`
          : `${(value / 1048576).toFixed(1)} MiB`;
  const label = track => (track === 'real-apps' ? 'SOURCE PROJECT' : 'HTML EXPERIENCE');
  const state = {
    data: null,
    models: [],
    comparison: [],
    sharedOnly: true,
    selectionHash: '',
    modelSettings: new Map(),
    buildNotices: new Map(),
    view: 'gallery',
    selected: null,
    video: null,
    categoryTask: null,
    categoryTrigger: null,
    categoryAllModels: false,
    collectionModel: null,
    modelTrigger: null,
    tab: 'preview',
    promptText: '',
    promptToken: 0,
    loading: false,
  };
  const noticeLabels = {
    'runtime-error': 'Runtime error',
    'slow-start': 'May take minutes to load',
    'run-cancelled': 'Agent run cancelled',
  };
  const headings = {
    gallery: ['Vibe benchmark', ''],
    models: ['Model index', 'Select a model to explore its collection, or open a build directly from the grid.'],
    videos: [
      'Video lab',
      'Each agent turns the same brief into a film, from research and script to sound and editing.',
    ],
    catalog: ['Prompts', 'Read a brief, copy it into your agent, or see what other models built.'],
    leaderboard: ['Scores', 'Independent evaluations of the finished builds.'],
    guide: ['Field guide', 'How to run a challenge and add a build to your own gallery.'],
    why: ['Why Trial?', 'A note from Pyro'],
  };
  const icon = name => `<svg class="icon i-${name}" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`;
  const countLabel = (n, singular) => `${n} ${singular}${n === 1 ? '' : 's'}`;
  const filterIDs = ['search', 'track-filter', 'model-filter', 'task-filter', 'status-filter', 'sort'];
  const storageKey = 'trial-by-pyro-ui-v1';
  const isPublic = () => state.data?.mode === 'public';
  const modelName = row => state.modelSettings.get(row.model_key)?.label || row.model || row.model_key;
  const promptIcon = task =>
    `<span class="prompt-icon task-icon" aria-hidden="true">${escape(task?.icon || '◇')}</span>`;
  const promptMark = task =>
    `<span class="prompt-mark">${promptIcon(task)}<span class="prompt-number">${task ? escape(task.id.slice(0, 2)) : '??'}</span></span>`;
  function modelColor(row) {
    const configured = state.modelSettings.get(row.model_key)?.color;
    if (configured) return configured;
    let hash = 0;
    for (const char of row.model_key) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
    return `hsl(${hash % 360} 55% 72%)`;
  }
  function compareModels(a, b) {
    const first = state.modelSettings.get(a.model_key),
      second = state.modelSettings.get(b.model_key);
    return (
      (second?.releaseDate || '').localeCompare(first?.releaseDate || '') ||
      (first?.order ?? Infinity) - (second?.order ?? Infinity) ||
      modelName(a).localeCompare(modelName(b)) ||
      a.model_key.localeCompare(b.model_key)
    );
  }
  const dateFormat = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  function releaseDate(row) {
    const date = state.modelSettings.get(row.model_key)?.releaseDate;
    return date ? dateFormat.format(new Date(date)) : '';
  }
  async function readGallerySettings() {
    const response = await fetch('/appsettings.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const config = await response.json();
    if (!Array.isArray(config?.models)) throw new Error('Expected a models array');
    const settings = new Map();
    config.models.forEach((model, order) => {
      if (
        !model ||
        typeof model.key !== 'string' ||
        !model.key.trim() ||
        settings.has(model.key) ||
        typeof model.label !== 'string' ||
        !model.label.trim() ||
        typeof model.color !== 'string' ||
        !/^#[0-9a-f]{6}$/i.test(model.color)
      ) {
        throw new Error('Each model needs a unique key, a label, and a six-digit hex color');
      }
      const iso = model.releaseDate;
      const valid =
        typeof iso === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
        Number.isFinite(Date.parse(iso)) &&
        new Date(iso).toISOString().startsWith(iso);
      settings.set(model.key, { label: model.label.trim(), color: model.color, order, releaseDate: valid ? iso : '' });
    });
    const notices = new Map();
    const configured = config.buildNotices;
    if (configured && typeof configured === 'object' && !Array.isArray(configured)) {
      for (const [id, notice] of Object.entries(configured)) {
        if (
          !id.trim() ||
          id.length > 250 ||
          /[\u0000-\u001f\u007f]/.test(id) ||
          !notice ||
          typeof notice !== 'object' ||
          Array.isArray(notice)
        )
          continue;
        if (
          typeof notice.type !== 'string' ||
          !Object.hasOwn(noticeLabels, notice.type) ||
          typeof notice.message !== 'string'
        )
          continue;
        const message = notice.message.trim();
        const scope = notice.scope === undefined ? 'all' : notice.scope;
        if (
          !message ||
          message.length > 500 ||
          /[\u0000-\u001f\u007f]/.test(notice.message) ||
          !['all', 'public'].includes(scope)
        )
          continue;
        notices.set(id, { type: notice.type, message, scope });
      }
    }
    return { models: settings, notices };
  }
  function buildNotice(row) {
    const notice = state.buildNotices.get(row.id);
    return notice && (notice.scope !== 'public' || isPublic()) ? notice : null;
  }
  function noticeHeading(notice) {
    return `<span class="notice-icon" aria-hidden="true">!</span><span>Attention: ${noticeLabels[notice.type]}</span>`;
  }
  function cardBuildNotice(row) {
    const notice = buildNotice(row);
    if (!notice) return '';
    return `<div class="build-notice card-build-notice" data-notice-type="${notice.type}" role="note">${noticeHeading(notice)}</div>`;
  }
  function detailBuildNotice(row) {
    const notice = buildNotice(row);
    if (!notice) return '';
    return `<aside class="build-notice detail-build-notice" data-notice-type="${notice.type}" aria-label="Build notice"><strong>${noticeHeading(notice)}</strong><p class="build-notice-message">${escape(notice.message)}</p></aside>`;
  }
  function liveBuildNotice(row) {
    const notice = buildNotice(row);
    if (!notice) return '';
    return `<details id="live-build-notice" class="live-info build-notice live-build-notice" data-notice-type="${notice.type}" open><summary class="button" aria-label="Build notice"><span class="notice-icon" aria-hidden="true">!</span><span class="live-notice-label">Notice</span></summary><div class="live-info-panel build-notice live-notice-panel" data-notice-type="${notice.type}"><div class="live-info-heading"><strong>${noticeHeading(notice)}</strong><button id="close-live-notice" class="icon-button" aria-label="Hide build notice">${icon('x')}</button></div><p class="build-notice-message">${escape(notice.message)}</p></div></details>`;
  }
  function modelProfile(row) {
    const profile = state.data?.model_profiles?.[row.model_key];
    return profile && typeof profile === 'object' && !Array.isArray(profile) ? profile : {};
  }
  const profileText = value => (typeof value === 'string' ? value.trim() : '');
  const providers = new Map([
    ['OpenAI', 'openai'],
    ['Anthropic', 'claude'],
    ['Google', 'gemini'],
    ['Cognition', 'devin'],
    ['xAI', 'grok'],
    ['Z.ai', 'zai'],
    ['Alibaba / Qwen', 'qwen'],
    ['Mistral AI', 'mistral'],
  ]);

  function modelMark(row) {
    const logo = providers.get(modelProfile(row).provider);
    const initials = modelName(row)
      .replace(/[^a-z0-9]/gi, '')
      .slice(0, 2)
      .toUpperCase();
    return `<span class="model-avatar ${logo || 'initials'}" aria-hidden="true">${logo ? icon(logo) : escape(initials || 'AI')}</span>`;
  }

  function setupLabel(row) {
    const profile = modelProfile(row);
    return [profile.harness, profile.setting].map(profileText).filter(Boolean).join(' · ');
  }

  function modelIdentity(row, setup = setupLabel(row)) {
    return `<div class="model-identity">
      ${modelMark(row)}
      <div>
        <span class="model-name">${escape(modelName(row))}</span>
        ${setup ? `<span class="model-setup">${escape(setup)}</span>` : ''}
        ${row.model_version ? `<span class="model-version">${escape(row.model_version)}</span>` : ''}
      </div>
    </div>`;
  }
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
  } catch {
    saved = {};
  }
  function setRecordedOnly(checked) {
    $('#recorded-only').checked = checked;
    $('#category-recorded-only').checked = checked;
  }
  setRecordedOnly(saved['recorded-only'] !== false);
  function saveSettings() {
    // A shared selection is a read-only starting point until the visitor edits it.
    state.selectionHash = '';
    if (location.hash.startsWith('#compare-models/')) {
      try {
        history.replaceState(null, '', location.pathname + location.search);
      } catch {
        /* Embeds may restrict history. */
      }
    }
    const settings = {
      view: state.view,
      comparison: state.comparison,
      sharedOnly: state.sharedOnly,
      'recorded-only': $('#recorded-only').checked,
    };
    filterIDs.forEach(id => (settings[id] = $('#' + id).value));
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      /* Browser storage can be disabled. */
    }
  }
  function toast(text) {
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    (dialogs.at(-1) || document.body).append($('#toast'));
    $('#toast').textContent = text;
    $('#toast').hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => ($('#toast').hidden = true), 2600);
  }
  const playHash = row => '#play/' + row.id.split('/').map(encodeURIComponent).join('/');
  const comparisonHash = key => '#compare/' + encodeURIComponent(key);
  const modelHash = key => '#model/' + encodeURIComponent(key);
  const videoHash = (experiment, video) =>
    video
      ? '#watch/' + encodeURIComponent(experiment.id) + '/' + video.youtube_id
      : '#videos/' + encodeURIComponent(experiment.id);
  const videoExperiments = () => state.data?.video_experiments || [];
  function findVideo(ref) {
    const parts = ref.split('/');
    if (parts.length > 2) return {};
    const [key, id] = parts;
    const experiment = videoExperiments().find(item => item.id === key);
    return { experiment, video: experiment?.videos.find(item => item.youtube_id === id) };
  }
  async function copyVideoLink(ref) {
    const { experiment, video } = findVideo(ref);
    if (!experiment) return;
    const share = (video || experiment).share_url;
    const url = new URL(isPublic() && share?.startsWith('/videos/') ? share : location.pathname, location.origin);
    if (!isPublic() || !share?.startsWith('/videos/')) url.hash = videoHash(experiment, video);
    try {
      await navigator.clipboard.writeText(url.href);
      toast(video ? 'Film link copied.' : 'Experiment link copied.');
    } catch {
      window.prompt('Copy this video lab link:', url.href);
    }
  }
  function renderVideos() {
    const experiments = videoExperiments();
    const count = experiments.reduce((total, item) => total + item.videos.length, 0);
    $('#video-lab-count').textContent =
      countLabel(experiments.length, 'experiment') + ' · ' + countLabel(count, 'film');
    $('#video-experiments').innerHTML =
      experiments
        .map(
          experiment => `
      <article class="video-experiment" id="video-experiment-${escape(experiment.id)}">
        <header class="video-brief">
          <div>
            <div class="eyebrow">${escape(experiment.format)}</div>
            <h2>${escape(experiment.title)}</h2>
            <p>${escape(experiment.description)}</p>
          </div>
          <div class="video-brief-actions">
            <button class="button" data-video-prompt="${escape(experiment.id)}">${icon('file-text')} Read prompt</button>
            <button class="icon-button" data-copy-video="${escape(experiment.id)}" title="Copy experiment link" aria-label="Copy link to video experiment: ${escape(experiment.title)}">${icon('link-2')}</button>
          </div>
        </header>
        <div class="video-grid">${[...experiment.videos]
          .sort(compareModels)
          .map(video => {
            const ref = escape(experiment.id + '/' + video.youtube_id);
            const title = escape(video.title || experiment.title),
              name = escape(modelName(video));
            return `<article class="video-card" style="--model-color:${modelColor(video)}">
            <button class="video-poster" data-watch-video="${ref}" aria-label="Watch ${name} · ${title} ${escape(video.duration)}">
              <img src="https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360" referrerpolicy="no-referrer">
              <span class="video-play">${icon('play')}</span>
              ${video.duration ? `<span class="video-duration">${escape(video.duration)}</span>` : ''}
            </button>
            <div class="video-card-caption">
              <h3>${title}</h3>
              <div class="card-bottom">
                ${modelIdentity(video, video.setting || '')}
                <div class="card-actions">
                  <button class="icon-button" data-copy-video="${ref}" title="Copy film link" aria-label="Copy film link: ${name}">${icon('link-2')}</button>
                  <a class="icon-button" href="https://www.youtube.com/watch?v=${video.youtube_id}" target="_blank" rel="noopener noreferrer" title="Watch on YouTube" aria-label="Watch ${name} on YouTube">${icon('arrow-up-right')}</a>
                </div>
              </div>
            </div>
          </article>`;
          })
          .join('')}</div>
        <div class="video-look-for">${icon('eye')}<p><strong>Look for</strong> ${escape(experiment.look_for)}</p></div>
      </article>`
        )
        .join('') || '<div class="empty"><h2>No films yet</h2></div>';
  }
  function openVideo(ref, updateUrl = true) {
    const { experiment, video } = findVideo(ref);
    if (!video || !/^[-\w]{11}$/.test(video.youtube_id)) return false;
    if (state.video === ref && $('#video-viewer').open) return true;
    if (state.view !== 'videos') setView('videos', false);
    state.video = ref;
    $('#video-kicker').textContent = experiment.title;
    $('#video-title').textContent = video.title || modelName(video);
    $('#video-model').innerHTML = [...experiment.videos]
      .sort(compareModels)
      .map(
        item =>
          `<option value="${escape(experiment.id + '/' + item.youtube_id)}">${escape(modelName(item))}${item.setting ? ' · ' + escape(item.setting) : ''}</option>`
      )
      .join('');
    $('#video-model').value = ref;
    $('#video-viewer').style.setProperty('--model-color', modelColor(video));
    $('#video-youtube').href = 'https://www.youtube.com/watch?v=' + video.youtube_id;
    $('#copy-video-link').dataset.copyVideo = ref;
    $('#video-look-for').textContent = experiment.look_for;
    const frame = document.createElement('iframe');
    frame.id = 'video-frame';
    frame.title = `${modelName(video)}: ${video.title || experiment.title}`;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + video.youtube_id + '?autoplay=1&rel=0';
    // YouTube requires the embedding origin even though the gallery defaults to no-referrer.
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    $('#video-stage').replaceChildren(frame);
    if (!$('#video-viewer').open) $('#video-viewer').showModal();
    if (updateUrl)
      try {
        history.pushState(null, '', videoHash(experiment, video));
      } catch {
        /* The player also works without history access. */
      }
    return true;
  }
  function closeVideo(updateUrl = true) {
    const experiment = state.video ? findVideo(state.video).experiment : null;
    $('#video-stage').replaceChildren();
    state.video = null;
    $('#video-viewer').close();
    if (updateUrl && location.hash.startsWith('#watch/'))
      try {
        history.replaceState(null, '', experiment ? videoHash(experiment) : '#videos');
      } catch {
        /* Playback has still stopped. */
      }
  }
  function copyLinkButton(row, className = 'button quiet') {
    if (!row.artifact.url) return '';
    const compact = className === 'copy-link';
    return `<button class="${compact ? 'icon-button ' : ''}${className}" data-copy-run="${escape(row.id)}"
      aria-label="Copy link to ${escape(modelName(row))}: ${escape(row.task_title)}" title="Copy build link">
      ${icon('link-2')}${compact ? '' : ' Copy link'}</button>`;
  }
  async function copyRunLink(id) {
    const row = state.data?.results.find(r => r.id === id);
    if (!row?.artifact.url) return;
    const share = isPublic() && typeof row.share_url === 'string' && row.share_url.startsWith('/share/');
    const url = new URL(share ? row.share_url : location.pathname, location.origin);
    if (!share) url.hash = playHash(row);
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Link copied. Opens the app at full size.');
    } catch {
      window.prompt('Copy this link to the live app:', url.href);
    }
  }
  function copyCategoryButton(key) {
    const task = state.data.catalog.find(task => task.id === key);
    return task
      ? `<button class="icon-button" data-copy-task="${escape(key)}" aria-label="Copy link to comparison: ${escape(task.title)}" title="Copy comparison link">${icon('link-2')}</button>`
      : '';
  }
  async function copyCategoryLink(key) {
    if (!state.data.catalog.some(task => task.id === key) || !state.data.results.some(row => row.task_id === key))
      return;
    const share = state.data.comparison_urls?.[key];
    const publicLink = isPublic() && typeof share === 'string' && share.startsWith('/compare/');
    const url = new URL(publicLink ? share : location.pathname, location.origin);
    if (!publicLink) url.hash = comparisonHash(key);
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Link copied. Opens the full prompt comparison.');
    } catch {
      window.prompt('Copy this link to the prompt comparison:', url.href);
    }
  }
  function copyModelButton(key) {
    const model = state.data.results.find(row => row.model_key === key);
    if (!model) return '';
    return `<button class="button" data-copy-model="${escape(key)}" aria-label="Copy link to model collection: ${escape(modelName(model))}" title="Share all builds from this model">${icon('link-2')} Copy link</button>`;
  }
  async function copyModelLink(key) {
    if (!state.data.results.some(row => row.model_key === key)) return;
    const share = state.data.model_urls?.[key];
    const publicLink = isPublic() && typeof share === 'string' && share.startsWith('/models/');
    const url = new URL(publicLink ? share : location.pathname, location.origin);
    if (!publicLink) url.hash = modelHash(key);
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Link copied. Opens all builds from this model.');
    } catch {
      window.prompt('Copy this link to the model collection:', url.href);
    }
  }
  async function copySelectionLink() {
    const url = new URL(location.pathname, location.origin);
    const scope = state.sharedOnly ? 'shared' : 'all';
    const keys = selectedModels().map(row => encodeURIComponent(row.model_key));
    url.hash = '#compare-models/' + scope + '/' + keys.join('/');
    try {
      await navigator.clipboard.writeText(url.href);
      toast('Model selection copied. Search and filters stay private.');
    } catch {
      window.prompt('Copy the link to these models', url.href);
    }
  }

  function openSelectionLink(route) {
    closeViewer();
    closeCategory(false);
    closeModel(false);
    closeVideo(false);
    const [, scope, ...parts] = route.split('/');
    let keys = [];
    try {
      keys = [...new Set(parts.map(part => decodeURIComponent(part)))];
    } catch {
      /* Invalid paths use the same fallback as unavailable models. */
    }
    if (
      !['shared', 'all'].includes(scope) ||
      keys.length < 2 ||
      !keys.every(key => state.coverage.has(key)) ||
      (scope === 'shared' && !sharedTasks(keys).size)
    ) {
      setView('gallery');
      $('#link-error').textContent =
        'This model comparison is unavailable. Choose a new selection with Compare models.';
      $('#link-error').hidden = false;
      return;
    }
    clearFilterValues();
    setComparison(keys, scope === 'shared');
    state.selectionHash = location.hash;
    setView('gallery', false, false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function restoreViewUrl(parentHash = '') {
    const hash = parentHash || (state.view === 'gallery' ? state.selectionHash : '#' + state.view);
    try {
      history.replaceState(null, '', location.pathname + location.search + hash);
    } catch {
      /* The dialog still closes when browser history is unavailable. */
    }
  }
  function clearPlayLink() {
    if (location.hash.startsWith('#play/')) {
      const comparison = $('#model-viewer').open
        ? modelHash(state.collectionModel)
        : $('#category-viewer').open && state.data.catalog.some(task => task.id === state.categoryTask)
          ? comparisonHash(state.categoryTask)
          : '';
      restoreViewUrl(comparison);
    }
  }
  function finishViewerClose() {
    if ($('#viewer').open) return;
    state.selected = null;
    $('#viewer').classList.remove('is-live');
    $('#viewer-content').replaceChildren();
    clearPlayLink();
  }
  function closeViewer() {
    $('#viewer').close();
    finishViewerClose();
  }
  function followRoute(fallback = 'gallery') {
    if (!state.data) return;
    $('#prompt-dialog').close();
    $('#compare-dialog').close('cancel');
    $('#link-error').hidden = true;
    const route = location.hash.slice(1);
    if (route.startsWith('compare-models/')) {
      openSelectionLink(route);
      return;
    }
    if (route === 'videos' || route.startsWith('videos/') || route.startsWith('watch/')) {
      let ref = '';
      try {
        ref = decodeURIComponent(route.slice(route.indexOf('/') + 1));
      } catch {
        /* Invalid links show the video lab. */
      }
      closeViewer();
      closeCategory(false);
      closeModel(false);
      if (route.startsWith('watch/') && openVideo(ref, false)) return;
      closeVideo(false);
      setView('videos', false);
      const experiment = videoExperiments().find(item => item.id === ref);
      if ((route !== 'videos' && !experiment) || route.startsWith('watch/')) {
        $('#link-error').textContent =
          'This video experiment or film is unavailable. Choose a film from the video lab.';
        $('#link-error').hidden = false;
      } else if (experiment)
        document
          .getElementById('video-experiment-' + experiment.id)
          ?.scrollIntoView({ behavior: 'instant', block: 'start' });
      return;
    }
    closeVideo(false);
    if (route.startsWith('model/')) {
      let key;
      try {
        key = decodeURIComponent(route.slice(6));
      } catch {
        /* Invalid links use the unavailable-collection message. */
      }
      closeViewer();
      closeCategory(false);
      if (state.data.results.some(row => row.model_key === key)) {
        if (state.collectionModel === key && $('#model-viewer').open) return;
        closeModel(false);
        setView('gallery', false);
        openModel(key, null, false);
        return;
      }
      closeModel(false);
      setView('gallery', false);
      $('#link-error').textContent =
        'This shared model collection is unavailable. Choose a model with submitted builds from the showcase.';
      $('#link-error').hidden = false;
      return;
    }
    if (route.startsWith('compare/')) {
      let key;
      try {
        key = decodeURIComponent(route.slice(8));
      } catch {
        /* Invalid links use the unavailable-comparison message. */
      }
      closeViewer();
      closeModel(false);
      if (state.data.catalog.some(task => task.id === key) && state.data.results.some(row => row.task_id === key)) {
        if (state.categoryTask === key && $('#category-viewer').open) return;
        closeCategory(false);
        setView('gallery', false);
        openCategory(key, null, true, false);
        return;
      }
      closeCategory(false);
      setView('gallery', false);
      $('#link-error').textContent =
        'This shared comparison is unavailable. Choose a prompt with submitted builds from the showcase.';
      $('#link-error').hidden = false;
      return;
    }
    if (route.startsWith('play/')) {
      let id;
      try {
        id = decodeURIComponent(route.slice(5));
      } catch {
        /* Malformed shared links use the unavailable-build message. */
      }
      const row = state.data.results.find(r => r.id === id && r.artifact.url);
      if (row) {
        if (!$('#model-viewer').open && state.categoryTask !== groupKey(row)) {
          closeCategory(false);
          if (state.view !== 'gallery' || !$('#cards').children.length) setView('gallery', false);
        }
        if (state.selected?.id === row.id && $('#viewer').open && $('#viewer').classList.contains('is-live')) return;
        const viewport = $('#viewer').classList.contains('is-live') ? $('#viewport-size').value : 'fit';
        playRun(row.id, false, viewport);
        return;
      }
      closeModel(false);
      closeCategory(false);
      closeViewer();
      setView('gallery');
      $('#link-error').textContent =
        'This shared build is unavailable. It may have been moved or removed. Choose a build from the showcase.';
      $('#link-error').hidden = false;
      return;
    }
    closeModel(false);
    closeCategory(false);
    closeViewer();
    setView(route || fallback);
  }
  function setMenu(open) {
    $('.menu-toggle').setAttribute('aria-expanded', String(open));
    $('.rail-links').classList.toggle('is-open', open);
  }

  function reflectAppearance() {
    const light = document.documentElement.dataset.theme === 'light';
    const closed = document.documentElement.dataset.sidebar === 'closed';
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.title = light ? 'Switch to dark theme' : 'Switch to light theme';
      button.setAttribute('aria-label', button.title);
    });
    $('meta[name="theme-color"]').content = light ? '#fafaf9' : '#101011';
    const toggle = $('#toggle-rail');
    toggle.title = closed ? 'Expand sidebar' : 'Collapse sidebar';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.setAttribute('aria-expanded', String(!closed));
    toggle.innerHTML = icon(closed ? 'panel-left-open' : 'panel-left-close');
  }

  function updateSearchHint() {
    const field = $('#search');
    const width = field.clientWidth;
    const hint =
      state.view === 'catalog' ? 'Search prompts' : width > 178 ? 'Search models or prompts' : 'Search builds';
    field.placeholder = width < 118 ? 'Search' : hint;
  }
  new ResizeObserver(updateSearchHint).observe($('#search'));

  function setView(view, updateUrl = true, persist = true) {
    if (!Object.hasOwn(headings, view) || (isPublic() && view === 'leaderboard')) view = 'gallery';
    if (state.view !== view) {
      showCoverageHint();
      $('#filter-toggle').setAttribute('aria-expanded', 'false');
      closeCategory();
      closeModel();
      closeVideo(false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    setMenu(false);
    // A background inventory refresh can finish after a new link failed.
    if (updateUrl || state.view !== view) $('#link-error').hidden = true;
    state.view = view;
    if (updateUrl)
      try {
        history.replaceState(null, '', view === 'gallery' ? location.pathname + location.search : '#' + view);
      } catch {
        /* Embeds may restrict history. */
      }
    document.body.dataset.section = view;
    Object.keys(headings).forEach(name => ($('#view-' + name).hidden = name !== view));
    const gallery = view === 'gallery',
      catalog = view === 'catalog',
      scores = view === 'leaderboard';
    const [title, description] = headings[view];
    $('#hero-title').textContent = title;
    $('#hero-description').textContent = description;
    $('#hero-description').hidden = !description;
    document.title = gallery ? 'Trial — A Vibe Benchmark by Pyro' : title + ' — Trial by Pyro';
    $('#filters').hidden = !(gallery || catalog || scores);
    $('#run-filters').hidden = catalog;
    $('.sort').hidden = !gallery;
    $('#compare-models').hidden = !gallery || state.models.length < 2;
    $('#recorded-only-filter').hidden = !gallery;
    updateSearchHint();
    $('.stats').hidden = !(gallery || scores);
    $('.workspace-tools').hidden = ['why', 'videos', 'guide'].includes(view);
    $('#random-build').hidden = !gallery;
    render();
    if (persist) saveSettings();
  }

  function renderNavigation() {
    document.querySelectorAll('.nav-button[data-view]').forEach(button => {
      const active = button.dataset.view === state.view;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    $('#model-nav').hidden = !state.models.length;
    const selected = chosenKeys();
    document.querySelectorAll('#model-list button').forEach(button => {
      const active = state.view === 'gallery' && selected.includes(button.dataset.browseModel);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function browseModel(key) {
    state.comparison = [];
    $('#model-filter').value = key;
    $('#search').value = '';
    $('#task-filter').value = $('#status-filter').value = $('#track-filter').value = 'all';
    goHome();
  }

  function goHome() {
    setView('gallery');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function fillSelect(id, entries, firstLabel, desired) {
    const el = $(id);
    const prior = desired ?? el.value;
    el.innerHTML =
      `<option value="all">${escape(firstLabel)}</option>` +
      entries
        .map(
          ([value, text, name]) =>
            `<option value="${escape(value)}"${name ? ` aria-label="${escape(name)}"` : ''}>${escape(text)}</option>`
        )
        .join('');
    el.value = [...el.options].some(option => option.value === prior) ? prior : 'all';
  }
  function chosenKeys() {
    const model = $('#model-filter').value;
    if (model !== 'all') return [model];
    return state.view === 'leaderboard' ? [] : state.comparison;
  }

  function selectedModels() {
    const keys = chosenKeys();
    return keys.length ? state.models.filter(row => keys.includes(row.model_key)) : state.models;
  }

  function sharedTasks(keys) {
    return new Set(
      state.data.catalog.filter(t => keys.every(key => state.coverage.get(key)?.has(t.id))).map(t => t.id)
    );
  }

  function matchingRuns() {
    if (!state.data) return [];
    const search = $('#search').value.trim().toLowerCase();
    const track = $('#track-filter').value,
      task = $('#task-filter').value;
    const models = chosenKeys(),
      status = isPublic() ? 'all' : $('#status-filter').value;
    const common = state.sharedOnly && models.length > 1 ? sharedTasks(models) : null;
    const rows = state.data.results.filter(row => {
      if (track !== 'all' && row.track !== track) return false;
      if (models.length && !models.includes(row.model_key)) return false;
      if (common && !common.has(row.task_id)) return false;
      if (task !== 'all' && row.task_id !== task) return false;
      if (status === 'scored' && row.score == null) return false;
      if (status === 'unscored' && row.score != null) return false;
      if (status === 'fail' && !row.checks.fail) return false;
      if (status === 'blocked' && !row.checks.blocked) return false;
      if (status === 'stale' && row.report_binding !== 'stale') return false;
      return !search || row.searchText.includes(search);
    });
    const sortMode = $('#sort').value;
    return rows.sort((a, b) => {
      if (sortMode === 'score') return (b.score ?? -1) - (a.score ?? -1) || compareModels(a, b);
      if (sortMode === 'task') return String(a.task_id).localeCompare(String(b.task_id)) || compareModels(a, b);
      return b.modified_at.localeCompare(a.modified_at) || compareModels(a, b);
    });
  }

  function clearFilterValues() {
    state.comparison = [];
    state.sharedOnly = true;
    for (const id of filterIDs) $('#' + id).value = id === 'search' ? '' : id === 'sort' ? 'task' : 'all';
    setRecordedOnly(true);
  }

  function resetFilters() {
    clearFilterValues();
    render();
    saveSettings();
  }

  function filtersActive() {
    if ($('#search').value || $('#track-filter').value !== 'all') return true;
    if (state.view === 'catalog') return false;
    return (
      chosenKeys().length > 0 ||
      $('#task-filter').value !== 'all' ||
      (!isPublic() && $('#status-filter').value !== 'all') ||
      (state.view === 'gallery' && ($('#sort').value !== 'task' || !$('#recorded-only').checked))
    );
  }

  // A single selection opens a collection. In a comparison, all rows use release order.
  function setComparison(keys, sharedOnly) {
    $('#model-filter').value = keys.length === 1 ? keys[0] : 'all';
    state.comparison = keys.length > 1 ? keys : [];
    state.sharedOnly = sharedOnly;
  }

  let pendingModels = [];
  function chooseModels() {
    pendingModels = [...chosenKeys()];
    $('#shared-only').checked = state.sharedOnly;
    $('#compare-options').innerHTML = state.models
      .map(
        row => `
      <label class="compare-option" style="--model-color:${modelColor(row)}">
        <input type="checkbox" value="${escape(row.model_key)}" ${pendingModels.includes(row.model_key) ? 'checked' : ''}>
        ${modelIdentity(row)}
        <span class="rank" aria-hidden="true"></span>
      </label>`
      )
      .join('');
    updateChoice();
    const dialog = $('#compare-dialog');
    dialog.returnValue = 'cancel';
    dialog.showModal();
    $('#compare-options').scrollTop = 0;
  }

  function updateChoice() {
    let order = 0;
    document.querySelectorAll('.compare-option input').forEach(input => {
      const rank = input.checked ? ++order : 0;
      input.closest('label').querySelector('.rank').textContent = rank || '';
    });
    const n = pendingModels.length;
    const common = n > 1 ? sharedTasks(pendingModels).size : 0;
    const shared = $('#shared-only').checked;
    $('#compare-summary').textContent =
      n > 1 ? countLabel(n, 'model') + ' · ' + countLabel(common, 'shared prompt') : 'Select at least two models';
    $('#apply-comparison').disabled = n < 2 || (shared && !common);
  }
  function checksSummary(row) {
    if (row.report_binding === 'stale') return '<span class="stale">Stale report</span>';
    const c = row.checks;
    const count = c.pass + c.fail + c.blocked + c['not-run'];
    if (!count) return 'No check report';
    return `<span class="pass">${c.pass} passed</span>${c.fail ? ` · <span class="fail">${c.fail} failed</span>` : ''}${c.blocked ? ` · <span class="blocked">${c.blocked} blocked</span>` : ''}`;
  }
  // Native lazy loading may fetch several screenfuls on both axes at once.
  // Delay full screenshots until their card is just outside the visible strip.
  const thumbnails = new IntersectionObserver(
    (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || !target.dataset.thumbnail) continue;
        observer.unobserve(target);
        target.src = target.dataset.thumbnail;
        delete target.dataset.thumbnail;
      }
    },
    { rootMargin: '320px 0px', scrollMargin: '0px 120px' }
  );

  function observeThumbnails() {
    thumbnails.disconnect();
    document.querySelectorAll('img[data-thumbnail]').forEach(image => thumbnails.observe(image));
  }

  function runCard(row, repeated = false, modelView = false) {
    const a = row.artifact,
      id = escape(row.id);
    const title = escape(row.task_title),
      description = escape(modelName(row)) + ': ' + title;
    const task = modelView ? state.data.catalog.find(task => task.id === row.task_id) : null;
    const status = row.score == null ? 'Not scored' : score(row.score) + ' / 100';
    const meta = a.demo ? 'Session demo' : a.kind === 'html' ? 'HTML build' : 'Source project';
    const image = a.screenshot_url
      ? `<img data-thumbnail="${escape(a.screenshot_url)}" alt="" decoding="async" width="1280" height="800">`
      : `<div class="card-placeholder">${promptIcon(row)}<span>${a.url ? 'Open preview' : a.exists ? 'Source available' : 'No artifact'}</span></div>`;
    const identity = modelView
      ? `<div class="model-card-identity">${promptMark(task)}<h4>${title}</h4></div>`
      : modelIdentity(row);
    const context =
      modelView && task
        ? `
      <div class="model-card-context">
        ${task.look_for?.trim() ? `<details class="model-card-guide"><summary>${icon('eye')} Look for</summary><p>${escape(task.look_for)}</p></details>` : ''}
        <button class="button quiet" data-open-prompt="${escape(task.id)}">${icon('file-text')} Prompt</button>
      </div>`
        : '';
    const action = a.url ? 'play-run' : 'open-run';
    const summary = repeated
      ? escape(row.run_id)
      : !isPublic() && row.report_binding !== 'none'
        ? checksSummary(row)
        : '';
    return `<article class="run-card${modelView ? ' model-run-card' : ''}">
      <div class="card-visual">
        <button class="screenshot-button" data-${action}="${id}" aria-label="${a.url ? 'Run build' : 'Inspect'} ${description}">
          ${image}
          <span class="screenshot-hint">${icon(a.url ? 'play' : 'info')}${a.url ? 'Run build' : 'Inspect'}</span>
        </button>
      </div>
      <div class="card-bottom">
        <div class="card-model">${identity}</div>
        <div class="card-actions">
          ${copyLinkButton(row, 'copy-link')}
          <button class="icon-button card-open" data-open-run="${id}" title="Build details · ${meta} · ${bytes(a.bytes)}" aria-label="Inspect ${description}">${icon('info')}</button>
          ${a.url ? `<button class="button play-build" data-play-run="${id}" aria-label="Run ${description}">${icon('play')}<span>Run</span></button>` : ''}
        </div>
      </div>
      ${cardBuildNotice(row)}
      ${context}
      ${summary || !isPublic() ? `<div class="card-meta"><span class="check-summary">${summary || bytes(a.bytes) + ' · ' + meta}</span>${isPublic() ? '' : `<span class="card-status ${row.score == null ? '' : 'scored'}">${status}</span>`}</div>` : ''}
    </article>`;
  }
  function modelRuns(key) {
    const order = new Map(state.data.catalog.map((task, index) => [task.id, index]));
    return state.data.results
      .filter(row => row.model_key === key)
      .sort(
        (a, b) =>
          (order.get(a.task_id) ?? Infinity) - (order.get(b.task_id) ?? Infinity) ||
          String(a.task_id || '').localeCompare(String(b.task_id || '')) ||
          a.run_id.localeCompare(b.run_id) ||
          a.id.localeCompare(b.id)
      );
  }
  function modelCollection(key, runs, expanded = false) {
    const all = modelRuns(key),
      model = all[0];
    if (!model || !runs.length) return '';
    const promptCount = new Set(
      runs.filter(row => state.data.catalog.some(task => task.id === row.task_id)).map(row => row.task_id)
    ).size;
    const counts = `${runs.length}${runs.length === all.length ? '' : ' of ' + all.length} ${all.length === 1 ? 'build' : 'builds'} · ${countLabel(promptCount, 'prompt')}`;
    const title = escape(modelName(model));
    const setup = setupLabel(model);
    return `<section class="model-collection" data-model="${escape(key)}" style="--model-color:${modelColor(model)}">
      <header class="model-collection-header">
        ${modelMark(model)}
        <div class="collection-heading">
          <h3${expanded ? ' id="model-title"' : ''}>${title}</h3>
          ${setup ? `<span class="model-collection-setup">${escape(setup)}</span>` : ''}
          <span class="model-collection-count">${counts}${releaseDate(model) ? ' · Released ' + releaseDate(model) : ''}</span>
        </div>
        <div class="model-collection-actions">
          ${copyModelButton(key)}
          ${expanded ? '' : `<button class="button" data-expand-model="${escape(key)}" aria-label="Expand ${title} model collection" title="Show all builds from this model">${icon('maximize-2')} Expand</button>`}
        </div>
      </header>
      <div class="model-grid">${runs.map(row => runCard(row, all.filter(other => groupKey(other) === groupKey(row)).length > 1, true)).join('')}</div>
    </section>`;
  }
  function renderModel() {
    if (!$('#model-viewer').open) return;
    const runs = modelRuns(state.collectionModel);
    if (!runs.length) {
      closeModel();
      return;
    }
    const scrollTop = $('#model-content').scrollTop;
    $('#model-content').innerHTML = modelCollection(state.collectionModel, runs, true);
    $('#model-content').scrollTop = scrollTop;
  }
  function openModel(key, trigger = null, updateUrl = true) {
    const runs = modelRuns(key);
    if (!runs.length) return;
    $('#link-error').hidden = true;
    closeCategory(false);
    state.collectionModel = key;
    state.modelTrigger = trigger;
    $('#model-content').innerHTML = modelCollection(key, runs, true);
    $('#model-viewer').showModal();
    $('#model-content').scrollTop = 0;
    observeThumbnails();
    if (updateUrl && location.hash !== modelHash(key))
      try {
        history.pushState(null, '', modelHash(key));
      } catch {
        /* Copy link remains available without browser history. */
      }
    $('#close-model').focus();
  }
  function finishModelClose() {
    if ($('#model-viewer').open) return;
    const key = state.collectionModel;
    const trigger = state.modelTrigger;
    state.collectionModel = null;
    state.modelTrigger = null;
    $('#model-content').replaceChildren();
    if (key) observeThumbnails();
    if (key && !$('#viewer').open && !$('#prompt-dialog').open) {
      const fallback = [...document.querySelectorAll('#cards [data-expand-model]')].find(
        button => button.dataset.expandModel === key
      );
      (trigger?.isConnected ? trigger : fallback || $('#model-filter')).focus({ preventScroll: true });
    }
  }
  function closeModel(updateUrl = true) {
    if (updateUrl && $('#model-viewer').open && location.hash.startsWith('#model/')) restoreViewUrl();
    $('#model-viewer').close();
    finishModelClose();
  }
  const groupKey = row => row.task_id || `unassigned:${row.id}`;
  function promptGroup(key, runs, expanded = false, allModels = false) {
    const first = runs[0],
      known = state.data.catalog.find(task => task.id === key);
    const models = allModels ? state.models : selectedModels();
    const comparisonModels =
      known && !$('#recorded-only').checked
        ? models
        : models.filter(model => runs.some(row => row.model_key === model.model_key));
    const guidance = known?.look_for?.trim()
      ? `
      <dl class="prompt-guide">
        <dt title="Look for">${icon('eye')}<span class="sr-only">Look for</span></dt>
        <dd>${escape(known.look_for)}</dd>
      </dl>`
      : '';
    const columns = comparisonModels
      .map(model => {
        const builds = runs.filter(row => row.model_key === model.model_key);
        const exists = state.coverage.get(model.model_key)?.has(key);
        const content = builds.length
          ? builds.map(row => runCard(row, builds.length > 1)).join('')
          : `<div class="missing-build">
            <div class="missing-visual">${icon('minus')}${exists ? 'No matching build' : 'No build recorded'}</div>
            <div class="card-bottom">${modelIdentity(model)}</div>
            <p class="missing-foot">${exists ? 'Hidden by the current filters.' : 'This model has not submitted this prompt.'}</p>
          </div>`;
        return `<div class="model-column" data-model="${escape(model.model_key)}" style="--model-color:${modelColor(model)}">${content}</div>`;
      })
      .join('');
    const title = escape(first.task_title);
    return `<section class="prompt-group" data-task="${escape(key)}">
      <header class="prompt-header">
        <div class="prompt-heading">
          ${promptMark(known)}
          <h3${expanded ? ' id="category-title"' : ''}>${title}</h3>
          <span class="prompt-category">${escape(first.category)}</span>
        </div>
        ${guidance}
        <div class="prompt-header-actions">
          ${known ? `<button class="button quiet" data-open-prompt="${escape(key)}" title="Read and copy prompt">${icon('file-text')} Prompt</button>` : ''}
          ${copyCategoryButton(key)}
          ${expanded ? '' : `<button class="icon-button expand-comparison" data-expand-task="${escape(key)}" aria-label="Expand ${title}" title="Expand comparison">${icon('maximize-2')}</button>`}
          <div class="comparison-toolbar">
            <span class="comparison-range" aria-live="polite" aria-atomic="true"></span>
            <div class="model-navigation" role="group" aria-label="Browse models for ${title}">
              <button class="icon-button model-arrow" data-shift-models="-1" aria-label="Previous models for ${title}">${icon('arrow-left')}</button>
              <button class="icon-button model-arrow" data-shift-models="1" aria-label="Next models for ${title}">${icon('arrow-right')}</button>
            </div>
          </div>
        </div>
      </header>
      <div class="group-builds" tabindex="0" role="group" aria-label="${title} model builds">${columns}</div>
    </section>`;
  }
  function comparisonPosition(group) {
    const viewport = group.querySelector('.group-builds');
    const columns = [...viewport.children];
    const gap = parseFloat(getComputedStyle(viewport).columnGap) || 0;
    const step = (columns[0]?.getBoundingClientRect().width || viewport.clientWidth) + gap;
    const visible = Math.max(1, Math.min(columns.length, Math.round((viewport.clientWidth + gap) / step) || 1));
    const first = Math.max(0, Math.min(columns.length - visible, Math.round(viewport.scrollLeft / step) || 0));
    return { viewport, columns, step, visible, first };
  }
  function updateComparison(group) {
    const { viewport, columns, visible, first } = comparisonPosition(group);
    const overflow = viewport.scrollWidth > viewport.clientWidth + 2;
    group.querySelector('.model-navigation').hidden = !overflow;
    group.querySelector('[data-shift-models="-1"]').disabled = viewport.scrollLeft <= 2;
    group.querySelector('[data-shift-models="1"]').disabled =
      viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 2;
    const range = group.querySelector('.comparison-range');
    const text = overflow
      ? `${first + 1}${visible === 1 ? '' : '–' + Math.min(columns.length, first + visible)} / ${columns.length}`
      : `${columns.length} ${columns.length === 1 ? 'model' : 'models'}`;
    if (range.textContent !== text) range.textContent = text;
  }
  function positionComparison(group, index) {
    const { viewport, columns, visible, step } = comparisonPosition(group);
    viewport.scrollTo({ left: Math.max(0, Math.min(columns.length - visible, index)) * step, behavior: 'instant' });
    updateComparison(group);
  }
  function shiftComparison(group, direction) {
    const { first } = comparisonPosition(group);
    positionComparison(group, first + direction);
  }
  function renderCategory() {
    if (!$('#category-viewer').open) return;
    const runs = (state.categoryAllModels ? state.data.results : matchingRuns()).filter(
      row => groupKey(row) === state.categoryTask
    );
    if (!runs.length) {
      closeCategory();
      return;
    }
    const scrollTop = $('#category-content').scrollTop;
    $('#category-content').innerHTML = promptGroup(state.categoryTask, runs, true, state.categoryAllModels);
    updateComparison($('#category-content .prompt-group'));
    $('#category-content').scrollTop = scrollTop;
  }
  function openCategory(key, trigger = null, allModels = false, updateUrl = true) {
    const runs = (allModels ? state.data.results : matchingRuns()).filter(row => groupKey(row) === key);
    if (!runs.length) return;
    closeModel(false);
    state.categoryTask = key;
    state.categoryTrigger = trigger;
    state.categoryAllModels = allModels;
    $('#category-content').innerHTML = promptGroup(key, runs, true, allModels);
    $('#category-viewer').showModal();
    $('#category-content').scrollTop = 0;
    updateComparison($('#category-content .prompt-group'));
    observeThumbnails();
    if (updateUrl && state.data.catalog.some(task => task.id === key) && location.hash !== comparisonHash(key))
      try {
        history.pushState(null, '', comparisonHash(key));
      } catch {
        /* Copy link remains available in embedded browsers. */
      }
    $('#close-category').focus();
  }
  function finishCategoryClose() {
    if ($('#category-viewer').open) return;
    const key = state.categoryTask;
    const trigger = state.categoryTrigger;
    state.categoryTask = null;
    state.categoryTrigger = null;
    state.categoryAllModels = false;
    $('#category-content').replaceChildren();
    if (key) observeThumbnails();
    if (!$('#viewer').open && !$('#prompt-dialog').open) {
      const fallback = [...document.querySelectorAll('#cards [data-expand-task]')].find(
        button => button.dataset.expandTask === key
      );
      (trigger?.isConnected ? trigger : fallback)?.focus({ preventScroll: true });
    }
  }
  function closeCategory(updateUrl = true) {
    if (updateUrl && $('#category-viewer').open && location.hash.startsWith('#compare/')) restoreViewUrl();
    $('#category-viewer').close();
    finishCategoryClose();
  }
  function renderGallery() {
    const rows = matchingRuns(),
      groups = new Map();
    for (const row of rows) {
      const key = groupKey(row);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
    const modelSet = JSON.stringify(chosenKeys());
    const positions = new Map();
    if ($('#cards').dataset.models === modelSet) {
      for (const group of document.querySelectorAll('#cards .prompt-group')) {
        if (group.querySelector('.group-builds').scrollLeft > 0)
          positions.set(group.dataset.task, comparisonPosition(group).first);
      }
    }
    $('#cards').dataset.models = modelSet;
    const ordered = [...groups.entries()].sort(([keyA, a], [keyB, b]) => {
      const mode = $('#sort').value;
      if (mode === 'recent') {
        const latest = r => r.reduce((last, x) => (x.modified_at > last ? x.modified_at : last), '');
        const diff = latest(b).localeCompare(latest(a));
        if (diff) return diff;
      }
      if (mode === 'score') {
        const max = r => Math.max(...r.map(x => x.score ?? -1));
        const diff = max(b) - max(a);
        if (diff) return diff;
      }
      return keyA.localeCompare(keyB);
    });
    const model = $('#model-filter').value;
    $('#cards').innerHTML =
      model === 'all' ? ordered.map(([key, runs]) => promptGroup(key, runs)).join('') : modelCollection(model, rows);
    document
      .querySelectorAll('#cards .prompt-group')
      .forEach(group => positionComparison(group, positions.get(group.dataset.task) || 0));

    const taskCount = ordered.filter(([key]) => state.data.catalog.some(task => task.id === key)).length;
    $('#group-count').textContent = taskCount;
    $('#group-context').textContent = taskCount === 1 ? 'prompt' : 'prompts';
    $('#result-count').textContent = rows.length;
    $('#result-context').textContent = rows.length === 1 ? 'build' : 'builds';
    $('#random-build').disabled = !rows.some(row => row.artifact.url);
    $('.active-filters').hidden = !filtersActive() || (model !== 'all' && rows.length > 0);
    $('.model-select').hidden = state.comparison.length > 0;
    $('#chosen-models').innerHTML = state.comparison.length
      ? '<div class="chosen-list">' +
        selectedModels()
          .map(
            row => `
      <button class="chosen-model" data-remove-model="${escape(row.model_key)}" aria-label="Remove ${escape(modelName(row))} from comparison" style="--model-color:${modelColor(row)}">
        ${modelMark(row)} ${escape(modelName(row))}${icon('x')}
      </button>`
          )
          .join('') +
        `</div>
         <button class="button quiet" data-choose-models>${icon('sliders-horizontal')} ${state.sharedOnly ? 'Shared prompts' : 'All prompts'}</button>
         <button class="button quiet" id="share-selection" aria-label="Share model selection" title="Copy these models and the prompt scope">${icon('link-2')} <span>Share<span class="share-detail"> selection</span></span></button>`
      : '';
    $('#empty-results').hidden = rows.length > 0;
    if (!rows.length) {
      const hasRuns = Boolean(state.data.results.length);
      $('#empty-results h2').textContent = hasRuns ? 'No matching builds' : 'No builds yet';
      $('#empty-results p').textContent = hasRuns
        ? 'Try a different prompt, model or search term.'
        : 'Choose a prompt, then import the result to see it here.';
      document.querySelectorAll('.empty-actions [data-view]').forEach(button => (button.hidden = hasRuns));
      $('.empty-actions [data-reset]').hidden = !hasRuns;
    }
  }

  function renderCatalog() {
    const term = $('#search').value.trim().toLowerCase(),
      track = $('#track-filter').value;
    const tasks = state.data.catalog.filter(
      t =>
        (track === 'all' || t.track === track) &&
        (!term || [t.id, t.title, t.description, t.category].join(' ').toLowerCase().includes(term))
    );
    $('#catalog-count').textContent = tasks.length;
    $('#catalog-grid').innerHTML =
      tasks
        .map(t => {
          const runs = state.data.results.filter(r => r.task_id === t.id);
          return `<article class="task-card ${escape(t.track)}">
        <div class="task-top">${promptMark(t)}<span>${escape(t.category)}</span></div>
        <h3>${escape(t.title)}</h3>
        <p>${escape(t.description)}</p>
        <div class="task-foot">
          <button class="button quiet" data-open-prompt="${escape(t.id)}">${icon('file-text')} Read prompt</button>
          ${
            runs.length
              ? `<button class="button quiet task-builds" data-expand-task="${escape(t.id)}" aria-label="Compare ${countLabel(runs.length, 'build')} for ${escape(t.title)}">
            ${countLabel(runs.length, 'build')}${icon('arrow-up-right')}</button>`
              : ''
          }
        </div>
      </article>`;
        })
        .join('') || '<p class="notice">No prompts match this search.</p>';
  }

  function renderCoverage() {
    const tasks = state.data.catalog;
    $('#view-models [data-choose-models]').disabled = state.models.length < 2;
    $('#coverage-label').hidden = !state.models.length;
    showCoverageHint();
    if (!state.models.length) {
      $('#coverage').innerHTML = '<p class="notice">No model submissions yet.</p>';
      return;
    }
    const headers = tasks.map(task => {
      const id = escape(task.id),
        number = id.slice(0, 2);
      const available = state.models.some(model => state.coverage.get(model.model_key).has(task.id));
      const title = escape(task.title);
      const action = available
        ? `<button data-expand-task="${id}" data-label="${number} · ${title}" aria-label="${number} · Compare ${title}" tabindex="-1">${number}</button>`
        : `<span data-label="${number} · ${title}" tabindex="-1">${number}</span>`;
      return `<th scope="col">${action}</th>`;
    });
    const body = state.models.map(row => {
      const name = escape(modelName(row)),
        builds = state.coverage.get(row.model_key);
      const count = tasks.filter(t => builds.has(t.id)).length;
      const date = releaseDate(row);
      const cells = tasks.map(task => {
        const run = builds.get(task.id)?.[0];
        const description = `${name} · ${escape(task.id.slice(0, 2))} · ${escape(task.title)}`;
        const cell = run
          ? `<button class="recorded" data-${run.artifact.url ? 'play-run' : 'open-run'}="${escape(run.id)}" aria-label="Open ${description}" data-label="${description}" tabindex="-1">${icon('play')}</button>`
          : `<span class="unrecorded" data-label="${description} · No build recorded" tabindex="-1"><span class="sr-only">No build recorded</span></span>`;
        return `<td>${cell}</td>`;
      });
      return `<tr style="--model-color:${modelColor(row)}">
        <th scope="row"><button class="matrix-model" data-expand-model="${escape(row.model_key)}" tabindex="-1">
          ${modelIdentity(row)}<span class="matrix-stats">${count}/${tasks.length}${date ? `<span class="matrix-date"><span class="sr-only">Released </span>${date}</span>` : ''}</span>
        </button></th>${cells.join('')}</tr>`;
    });
    $('#coverage').innerHTML = `<div class="matrix-scroll">
      <table class="matrix" role="grid" aria-label="Builds by model and prompt" aria-describedby="coverage-label">
      <thead><tr><th scope="col">Model · newest first</th>${headers.join('')}</tr></thead>
      <tbody>${body.join('')}</tbody></table></div>`;
    $('.matrix .matrix-model').tabIndex = 0;
  }

  // Keep the entire matrix at one stop in the Tab order. Empty slots are
  // focusable with arrow keys so moving vertically always keeps the prompt.
  function moveCoverageFocus(event) {
    const cell = event.target.closest('td,th');
    if (!cell || event.altKey || event.ctrlKey || event.metaKey) return;
    const table = cell.closest('table');
    let row = cell.parentElement.rowIndex,
      column = cell.cellIndex;
    switch (event.key) {
      case 'ArrowLeft':
        column--;
        break;
      case 'ArrowRight':
        column++;
        break;
      case 'ArrowUp':
        row--;
        break;
      case 'ArrowDown':
        row++;
        break;
      case 'Home':
        column = row === 0 ? 1 : 0;
        break;
      case 'End':
        column = table.rows[row].cells.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = table.rows[row]?.cells[column]?.firstElementChild;
    if (!next) return;
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    showCoverageHint(next);
  }

  function showCoverageHint(target) {
    const tip = $('#coverage-tip');
    const cell = target?.closest('[data-label]');
    tip.hidden = true;
    if (!cell) return;
    const id = cell.dataset.playRun || cell.dataset.openRun;
    const image = id && state.data.results.find(row => row.id === id)?.artifact.screenshot_url;
    tip.replaceChildren();
    if (image) {
      const preview = document.createElement('img');
      preview.src = image;
      preview.alt = '';
      tip.append(preview);
    }
    const caption = document.createElement('span');
    caption.textContent = cell.dataset.label;
    tip.append(caption);
    tip.hidden = false;
    const rect = cell.getBoundingClientRect();
    const left = rect.left + (rect.width - tip.offsetWidth) / 2;
    const top = rect.top > tip.offsetHeight + 16 ? rect.top - tip.offsetHeight - 10 : rect.bottom + 10;
    tip.style.left = Math.max(9, Math.min(innerWidth - tip.offsetWidth - 9, left)) + 'px';
    tip.style.top = Math.max(9, Math.min(innerHeight - tip.offsetHeight - 9, top)) + 'px';
  }

  function renderLeaderboard() {
    const rows = matchingRuns();
    let content = '';
    for (const track of ['html', 'real-apps']) {
      const trackRows = rows.filter(r => r.track === track);
      if (!trackRows.length) continue;
      const groups = new Map();
      for (const row of trackRows) {
        if (!groups.has(row.model_key))
          groups.set(row.model_key, {
            model: row,
            runs: 0,
            scored: 0,
            tasks: new Map(),
            scoredTasks: new Map(),
            stale: 0,
          });
        const g = groups.get(row.model_key);
        g.runs++;
        g.stale += Number(row.report_binding === 'stale');
        if (row.task_id) g.tasks.set(row.task_id, true);
        if (row.score != null && row.task_id && state.data.catalog.some(t => t.id === row.task_id)) {
          g.scored++;
          if (!g.scoredTasks.has(row.task_id)) g.scoredTasks.set(row.task_id, []);
          g.scoredTasks.get(row.task_id).push(row.score);
        }
      }
      const entries = [...groups.values()]
        .map(g => {
          const means = [...g.scoredTasks.values()].map(values => values.reduce((a, b) => a + b, 0) / values.length);
          return { ...g, mean: means.length ? means.reduce((a, b) => a + b, 0) / means.length : null };
        })
        .sort((a, b) => (b.mean ?? -1) - (a.mean ?? -1) || compareModels(a.model, b.model));
      content += `<h3 class="leader-title">${track === 'html' ? 'HTML experiences' : 'Source projects'}</h3><div class="table-wrap"><table><thead><tr><th>Model</th><th>Task-weighted score</th><th>Scored tasks</th><th>Scored runs</th><th>Total runs</th><th>Coverage</th></tr></thead><tbody>${entries
        .map(
          g =>
            `<tr><td class="score-model" style="--model-color:${modelColor(g.model)}">${escape(modelName(g.model))}${g.stale ? `<div class="tiny stale">${g.stale} stale report(s) excluded</div>` : ''}</td><td class="table-score">${score(g.mean)}</td><td>${g.scoredTasks.size}</td><td>${g.scored}</td><td>${g.runs}</td><td class="tiny">${
              [...g.tasks.keys()]
                .sort()
                .map(id => escape(id.slice(0, 2)))
                .join(', ') || 'Unassigned'
            }</td></tr>`
        )
        .join('')}</tbody></table></div>`;
    }
    $('#leaderboard-content').innerHTML =
      content ||
      '<div class="empty"><h2>No matching runs yet.</h2><p>Import results and attach independent evaluator scores to see model summaries.</p></div>';
  }
  function render() {
    if (!state.data) return;
    const views = {
      gallery: renderGallery,
      models: renderCoverage,
      catalog: renderCatalog,
      videos: renderVideos,
      leaderboard: renderLeaderboard,
    };
    views[state.view]?.();
    if (state.view === 'leaderboard') $('.model-select').hidden = false;
    renderNavigation();
    renderCategory();
    renderModel();
    observeThumbnails();
    $('#clear-filters').hidden = !filtersActive();
    $('#filter-toggle').classList.toggle(
      'has-options',
      ['track-filter', 'model-filter', 'task-filter', 'status-filter'].some(id => $('#' + id).value !== 'all') ||
        $('#sort').value !== 'task' ||
        !$('#recorded-only').checked
    );
  }
  async function loadData() {
    if (state.loading) return;
    state.loading = true;
    $('#refresh').disabled = true;
    $('#connection-status').textContent = 'Scanning…';
    $('#link-error').hidden = true;
    try {
      const [inventory, settings] = await Promise.allSettled([
        fetch('/api/data', { cache: 'no-store' }).then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        }),
        readGallerySettings(),
      ]);
      if (inventory.status === 'rejected') throw inventory.reason;
      const data = inventory.value;
      if (!Array.isArray(data.results) || !Array.isArray(data.catalog)) throw new Error('Invalid gallery response');
      state.modelSettings = settings.status === 'fulfilled' ? settings.value.models : new Map();
      state.buildNotices = settings.status === 'fulfilled' ? settings.value.notices : new Map();
      data.results = data.results.map(row => ({ ...row, tags: Array.isArray(row.tags) ? row.tags : [] }));
      const first = state.data === null;
      state.data = data;
      document.querySelector('.nav-button[data-view="leaderboard"]').hidden = isPublic();
      document.querySelector('[data-tab="evidence"]').hidden = isPublic();
      document.querySelector('.status-select').hidden = isPublic();
      $('#stat-scored').parentElement.hidden = isPublic();
      document.querySelector('.stats').classList.toggle('public-stats', isPublic());
      state.models = [...new Map(data.results.map(r => [r.model_key, r])).values()].sort(compareModels);
      state.coverage = new Map(state.models.map(row => [row.model_key, new Map()]));
      for (const row of data.results) {
        const tasks = state.coverage.get(row.model_key);
        if (!tasks.has(row.task_id)) tasks.set(row.task_id, []);
        tasks.get(row.task_id).push(row);
        row.searchText = [
          modelName(row),
          row.model,
          row.model_key,
          row.model_version,
          row.run_id,
          row.task_id,
          row.task_title,
          row.category,
          row.notes,
          setupLabel(row),
          modelProfile(row).provider,
          ...row.tags,
        ]
          .join(' ')
          .toLowerCase();
      }
      const preference = first ? saved.comparison : state.comparison;
      const selection = [...new Set(Array.isArray(preference) ? preference : [])].filter(key =>
        state.coverage.has(key)
      );
      state.comparison = selection.length > 1 ? selection : [];
      if (first) state.sharedOnly = saved.sharedOnly !== false;
      const models = state.models.map(row => [row.model_key, modelName(row)]);
      $('#model-list').innerHTML = state.models
        .map(
          row => `
        <button class="model-link" data-browse-model="${escape(row.model_key)}" style="--model-color:${modelColor(row)}"
          title="${escape(modelName(row))}${releaseDate(row) ? ' · Released ' + releaseDate(row) : ''}">
          ${modelMark(row)}<span>${escape(modelName(row))}</span>
          <span class="nav-count">${modelRuns(row.model_key).length}</span>
        </button>`
        )
        .join('');
      fillSelect('#model-filter', models, 'All models', first ? saved['model-filter'] : undefined);
      fillSelect(
        '#task-filter',
        data.catalog.map(t => [
          t.id,
          `${t.icon || '◇'} ${t.id.slice(0, 2)} · ${t.title}`,
          `${t.id.slice(0, 2)} · ${t.title}`,
        ]),
        'All prompts',
        first ? saved['task-filter'] : undefined
      );
      const tracks = [
        ...new Set(
          [...data.catalog, ...data.results].map(row => row.track).filter(track => typeof track === 'string' && track)
        ),
      ].sort();
      fillSelect(
        '#track-filter',
        tracks.map(track => [
          track,
          track === 'html' ? 'HTML experiences' : track === 'real-apps' ? 'Source projects' : track,
        ]),
        'All tracks',
        first ? saved['track-filter'] : undefined
      );
      $('#track-filter-wrap').hidden = tracks.length <= 1;
      if (tracks.length <= 1) $('#track-filter').value = 'all';
      if (first)
        for (const id of ['search', 'status-filter', 'sort'])
          if (saved[id] !== undefined) {
            const el = $('#' + id);
            el.value = saved[id];
            if (el.tagName === 'SELECT' && el.selectedIndex < 0) el.selectedIndex = 0;
          }
      document.querySelector('#sort option[value="score"]').hidden = isPublic();
      if (isPublic() && $('#sort').value === 'score') $('#sort').value = 'task';
      $('#stat-models').textContent = data.summary.models;
      $('#stat-runs').textContent = data.summary.runs;
      $('#stat-tasks').innerHTML =
        `${data.summary.tasks} <small${data.summary.tasks === data.catalog.length ? ' class="sr-only"' : ''}>/ ${data.catalog.length}</small>`;
      $('#stat-scored').textContent = data.summary.scored_runs;
      $('#nav-count').textContent = data.summary.runs;
      $('#nav-prompt-count').textContent = data.catalog.length;
      $('#hero-prompt-count').textContent = data.catalog.length;
      $('#nav-model-count').textContent = state.models.length;
      $('#nav-video-count').textContent = videoExperiments().reduce((n, item) => n + item.videos.length, 0);
      $('#cards').setAttribute('aria-busy', 'false');
      $('#error-banner').hidden = settings.status === 'fulfilled';
      if (settings.status === 'rejected')
        $('#error-banner').textContent =
          `Model settings could not be loaded: ${settings.reason.message}. Using default names, alphabetical order, and fallback colors. Check appsettings.json and refresh.`;
      $('#connection-status').textContent = isPublic() ? 'Public gallery · ready' : 'Local gallery · ready';
      $('#footer-status').textContent = 'A vibe benchmark';
      if (first) followRoute(saved.view || 'gallery');
      else {
        setView(state.view, false, false);
        if (state.selected) {
          const fresh = data.results.find(r => r.id === state.selected.id);
          if (fresh) {
            const live = $('#viewer').classList.contains('is-live');
            state.selected = fresh;
            renderViewer();
            if (live) launchPreview(false);
          } else closeViewer();
        }
      }
    } catch (error) {
      $('#error-banner').textContent =
        `Could not read the gallery: ${error.message}. Start the Python gallery server and retry.`;
      $('#error-banner').hidden = false;
      $('#connection-status').textContent = 'Connection error';
    } finally {
      state.loading = false;
      $('#refresh').disabled = false;
    }
  }
  async function openPrompt(taskId, isVideo = false) {
    const task = (isVideo ? videoExperiments() : state.data?.catalog)?.find(t => t.id === taskId);
    if (!task) return;
    $('#prompt-mark').innerHTML = isVideo ? '<span class="video-glyph" aria-hidden="true">▷</span>' : promptMark(task);
    const token = ++state.promptToken;
    state.promptText = '';
    $('#prompt-title').textContent = task.title;
    $('#prompt-content').textContent = 'Loading prompt…';
    $('#copy-status').textContent = '';
    $('#copy-prompt').disabled = true;
    const url = isVideo ? task.prompt_url : `/prompts/${encodeURIComponent(taskId)}/prompt.md`;
    $('#download-prompt').href = url;
    $('#download-prompt').target = '_blank';
    $('#download-prompt').rel = 'noopener';
    if (!$('#prompt-dialog').open) $('#prompt-dialog').showModal();
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      if (token !== state.promptToken) return;
      state.promptText = text;
      $('#prompt-content').textContent = text;
      $('#copy-prompt').disabled = false;
    } catch (error) {
      if (token === state.promptToken) $('#prompt-content').textContent = `Could not load prompt: ${error.message}`;
    }
  }
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(state.promptText);
      $('#copy-status').textContent = 'Copied complete prompt.';
    } catch {
      const area = document.createElement('textarea');
      area.value = state.promptText;
      area.style.cssText = 'position:fixed;left:-10000px;top:0';
      $('#prompt-dialog').append(area);
      area.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      area.remove();
      $('#copy-status').textContent = copied
        ? 'Copied complete prompt.'
        : 'Clipboard unavailable. Select the prompt text and copy it manually.';
    }
  }
  async function copyHash(hash) {
    try {
      await navigator.clipboard.writeText(hash);
      toast('SHA-256 copied');
    } catch {
      window.prompt('Copy the SHA-256 hash', hash);
    }
  }

  function playRun(id, updateUrl = true, viewport = 'fit') {
    const row = state.data.results.find(build => build.id === id);
    if (!row?.artifact.url) return;
    state.selected = row;
    state.tab = 'preview';
    $('#link-error').hidden = true;
    launchPreview(updateUrl, 'back-to-build', viewport);
  }

  function openRun(id) {
    const row = state.data?.results.find(r => r.id === id);
    if (!row) return;
    state.selected = row;
    state.tab = 'preview';
    $('#link-error').hidden = true;
    renderViewer();
    if (!$('#viewer').open) $('#viewer').showModal();
  }
  function sourceLink(a) {
    return a.source_url ? (isPublic() || a.kind === 'project' ? a.source_url : a.source_url + '?download=1') : null;
  }
  function isolatedArtifact(row) {
    try {
      const url = new URL(row.artifact.url, location.href);
      return ['http:', 'https:'].includes(url.protocol) && url.origin !== location.origin;
    } catch {
      return false;
    }
  }
  function viewportSelector() {
    return `<select id="viewport-size">
      <option value="fit">Full viewport</option>
      <option value="1280x800">Desktop · 1280 × 800</option>
      <option value="768x1024">Tablet · 768 × 1024</option>
      <option value="390x844">Mobile · 390 × 844</option>
    </select>`;
  }

  function previewContent(row) {
    const a = row.artifact;
    const start = a.url
      ? `<button id="launch-preview" class="button primary">${icon('play')} Launch live preview</button>`
      : '';
    const kinds = { html: 'Self-contained HTML', project: 'Multi-file source project', archive: 'Source archive' };
    const kind = a.demo ? 'Disposable gallery demo' : kinds[a.kind] || 'No artifact supplied';
    const image = `<img class="preview-image" src="${escape(a.screenshot_url)}" alt="Submitted screenshot">`;
    const content = a.screenshot_url
      ? `
      <div>
        ${a.url ? `<button class="preview-screen" aria-label="Run ${escape(row.task_title)}">${image}</button>` : image}
        <div class="preview-prompt">${start}</div>
      </div>`
      : `
      <div class="preview-prompt">
        <span class="visual-icon" aria-hidden="true">${escape(row.icon)}</span>
        <h3>${a.url ? 'Live preview available' : a.exists ? 'Source available' : 'No artifact was recorded.'}</h3>
        <p>${a.url ? 'Launch the app to test its controls and behavior.' : 'No application is launched automatically. Review the source and its startup instructions, launch it manually in a disposable environment, then provide its loopback URL in metadata.json.'}</p>
        ${start}
        ${!a.url && a.source_url ? `<a class="button" href="${escape(sourceLink(a))}" download>${icon('download')} Download source</a>` : ''}
      </div>`;
    const note = a.demo
      ? 'This demo keeps changes only while it is open. Reset or reload starts fresh. Backend durability and security are evaluated in the full local app.'
      : isPublic()
        ? isolatedArtifact(row)
          ? 'Your saved data stays in this browser. Use Open app if your browser restricts embedded features.'
          : 'This deployment has no separate app origin. Browser storage remains restricted.'
        : 'For persistence or authentication checks, use Open app in a separate browser context.';
    return `<div class="preview-controls">
        <span>${kind} · ${bytes(a.bytes)}</span>
        <div><label for="viewport-size">Viewport</label>${viewportSelector()}</div>
      </div>
      ${a.warning ? `<div class="notice">${escape(a.warning)}</div>` : ''}
      <div id="preview-area" class="preview-area">${content}</div>
      <p class="viewer-note">${note}</p>`;
  }
  function evidenceContent(row) {
    const a = row.artifact;
    const c = row.checks;
    const binding =
      row.report_binding === 'stale'
        ? 'This report belongs to different source bytes. Its score is excluded until the artifact is evaluated again.'
        : row.report_binding === 'unbound'
          ? 'This report has no artifact hash. Its provenance is not bound to the displayed source.'
          : row.report_binding === 'match'
            ? 'Report hash matches the displayed source. The observations are evaluator-supplied.'
            : 'No evaluator report was supplied.';
    return `<div class="notice ${row.report_binding === 'stale' ? 'danger' : ''}">${escape(binding)}</div><div class="evidence-counts"><span class="pass">${c.pass} passed</span><span class="fail">${c.fail} failed</span><span class="blocked">${c.blocked} blocked</span><span>${c['not-run']} not run</span></div>${a.checks.length ? `<div class="table-wrap"><table><thead><tr><th>Check</th><th>Status</th><th>Observed evidence</th></tr></thead><tbody>${a.checks.map(check => `<tr><td><code>${escape(check.id)}</code><span class="check-title">${escape(check.label || '')}</span></td><td class="${escape(check.status)}">${escape(check.status)}</td><td class="check-evidence">${escape(check.evidence || check.notes || 'No evidence supplied.')}${check.evidence && check.notes ? '<br>' + escape(check.notes) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="notice">No check outcomes recorded. Add evaluator observations in report.json; absence of errors or a screenshot alone does not prove a pass.</div>'}<div class="detail-section"><h3>Run notes</h3><pre>${escape(row.notes || 'No notes supplied.')}</pre></div><p class="viewer-note">Agent-authored logs remain in evidence/ on disk and are separate from evaluator-owned reports.</p>`;
  }
  function detailSection(title, value, wide = false) {
    return `<section class="detail-section${wide ? ' wide' : ''}"><h3>${escape(title)}</h3><pre>${escape(typeof value === 'string' ? value : JSON.stringify(value ?? {}, null, 2))}</pre></section>`;
  }
  function profileLink(label, url) {
    const text = escape(label);
    try {
      const link = new URL(url);
      if (['http:', 'https:'].includes(link.protocol) && !link.username && !link.password && !/[\s\\]/.test(url))
        return `<a href="${escape(link.href)}" target="_blank" rel="noopener noreferrer">${text} <span aria-hidden="true">↗</span></a>`;
    } catch {
      /* Optional homepages may be absent. */
    }
    return text;
  }
  function modelSetupContent(row) {
    const profile = modelProfile(row);
    const fields = [
      ['Provider', 'provider'],
      ['Harness', 'harness'],
      ['Setting', 'setting'],
      ['Runtime', 'runtime'],
      ['Quantization', 'quantization'],
    ].filter(([, key]) => profileText(profile[key]));
    if (!fields.length) return '';
    const date = releaseDate(row);
    return `<dl class="setup-facts">
      ${date ? `<div><dt>Released</dt><dd>${date}</dd></div>` : ''}
      ${fields.map(([label, key]) => `<div><dt>${label}</dt><dd>${profileLink(profileText(profile[key]), profile[key + '_url'])}</dd></div>`).join('')}
    </dl>
    <p class="setup-note">Shared setup for this model’s collection. Effort settings vary by tool and may represent different budgets.</p>`;
  }

  function detailsContent(row) {
    const a = row.artifact,
      setup = modelSetupContent(row);
    const profile = setup
      ? `<section class="detail-section model-setup-details"><h3>Model setup</h3>${setup}</section>`
      : '';
    if (isPublic())
      return `
      <div class="detail-grid public-details">
        ${profile}
        <section class="detail-section">
          <h3>Build identity</h3>
          <dl class="setup-facts">
            <div><dt>Model</dt><dd>${escape(modelName(row))}</dd></div>
            <div><dt>Prompt</dt><dd>${escape(row.task_title)}</dd></div>
            <div><dt>File</dt><dd>${escape(a.filename)}</dd></div>
            <div><dt>Size</dt><dd>${bytes(a.bytes)} (${escape(a.bytes)} bytes)</dd></div>
            ${
              a.sha256
                ? `<div><dt>SHA-256</dt><dd><code>${escape(a.sha256)}</code>
              <button id="copy-hash" class="icon-button" aria-label="Copy SHA-256" title="Copy SHA-256">${icon('copy')}</button>
            </dd></div>`
                : ''
            }
          </dl>
        </section>
      </div>
      <p class="viewer-note">The public gallery omits evaluation records and development evidence.</p>`;
    return `${profile}<div class="detail-grid">${detailSection('Artifact identity', { file: a.filename, kind: a.kind, bytes: a.bytes, authored_files: a.file_count, sha256: a.sha256, digest_version: a.digest_version || 'SHA-256 of file bytes' })}${detailSection('Score & rubric', { score: row.score, reported_score: row.reported_score, rubric: row.rubric, report_binding: row.report_binding, dimensions: row.score_details })}${a.manifest ? detailSection('Declared project manifest — display only, never executed', a.manifest, true) : ''}${detailSection('Execution metrics', row.metrics)}${detailSection('Environment & parameters', { environment: row.environment, parameters: row.parameters })}${detailSection('Metadata', row.metadata, true)}</div><p class="viewer-note">Project downloads omit known dependency, runtime, database and secret-file patterns. This is not a complete secret scanner; inspect all source before sharing it.</p>`;
  }
  function renderViewer() {
    const row = state.selected;
    if (!row) return;
    $('#viewer').classList.remove('is-live');
    $('#viewer').style.setProperty('--model-color', modelColor(row));
    $('#viewer-prompt-mark').innerHTML = promptMark(state.data.catalog.find(task => task.id === row.task_id));
    $('#viewer-title').textContent = row.task_title;
    $('#viewer-kicker').textContent = row.run_id === row.task_id ? modelName(row) : `${modelName(row)} / ${row.run_id}`;
    document.querySelectorAll('[data-tab]').forEach(button => {
      const active = button.dataset.tab === state.tab;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    const a = row.artifact;
    $('#viewer-actions').innerHTML = `
      ${copyLinkButton(row)}
      ${row.prompts.prompt ? `<button class="button quiet" data-open-prompt="${escape(row.task_id)}">${icon('file-text')} Prompt</button>` : ''}
      ${a.source_url ? `<a class="button quiet" href="${escape(sourceLink(a))}" download>${icon('download')} Source</a>` : ''}
      ${a.url ? `<a class="button quiet" href="${escape(a.url)}" target="_blank" rel="noopener noreferrer">Open app ${icon('arrow-up-right')}</a>` : ''}`;
    $('#viewer-content').innerHTML =
      detailBuildNotice(row) +
      (state.tab === 'preview'
        ? previewContent(row)
        : state.tab === 'evidence'
          ? evidenceContent(row)
          : detailsContent(row));
  }
  function resizeFrame() {
    const frame = $('#artifact-frame');
    if (!frame) return;
    const value = $('#viewport-size').value;
    if (value === 'fit') {
      frame.style.width = '100%';
      frame.style.height = '100%';
    } else {
      const [width, height] = value.split('x');
      frame.style.width = width + 'px';
      frame.style.height = height + 'px';
    }
  }
  function comparableBuilds(row) {
    if (!row.task_id || !state.data.catalog.some(task => task.id === row.task_id)) return [row];
    return state.data.results
      .filter(run => run.task_id === row.task_id && run.artifact.url)
      .sort((a, b) => compareModels(a, b) || a.run_id.localeCompare(b.run_id));
  }
  function liveModelControl(row) {
    const builds = comparableBuilds(row);
    const options = builds
      .map(run => {
        const repeated = builds.filter(other => other.model_key === run.model_key).length > 1;
        return `<option value="${escape(run.id)}"${run.id === row.id ? ' selected' : ''}>${escape(modelName(run))}${repeated ? ' · ' + escape(run.run_id) : ''}</option>`;
      })
      .join('');
    return `<label class="live-model">${promptIcon(row)}<span class="sr-only">Model for this prompt</span><select id="live-model"${builds.length < 2 ? ' disabled' : ''}>${options}</select></label>`;
  }
  function liveGuidance(row) {
    const hint = state.data.catalog.find(task => task.id === row.task_id)?.look_for;
    if (typeof hint !== 'string' || !hint.trim()) return '';
    return `<details class="live-info live-guide"><summary class="button">Look for</summary><div class="live-info-panel live-guide-panel"><div class="live-info-heading"><strong class="prompt-title-with-icon">${promptIcon(row)}<span>${escape(row.task_title)}</span></strong><button id="close-live-guide" class="icon-button" aria-label="Close Look for">${icon('x')}</button></div><p>${escape(hint)}</p></div></details>`;
  }
  function liveSetup(row) {
    const setup = modelSetupContent(row);
    if (!setup) return '';
    return `<details class="live-info live-setup"><summary class="button">Setup</summary><div class="live-info-panel live-setup-panel"><div class="live-info-heading"><strong>${escape(modelName(row))} · Setup</strong><button id="close-live-setup" class="icon-button" aria-label="Close setup">${icon('x')}</button></div>${setup}</div></details>`;
  }
  function closeLiveInfo() {
    const info = $('.live-info[open]');
    if (!info) return false;
    info.open = false;
    info.querySelector('summary').focus();
    return true;
  }
  function switchLiveModel(id) {
    if (!state.selected || !$('#viewer').classList.contains('is-live')) return;
    const row = comparableBuilds(state.selected).find(run => run.id === id);
    if (!row || row.id === state.selected.id) return;
    state.selected = row;
    launchPreview(true, 'live-model');
  }
  function launchPreview(
    updateUrl = true,
    focusTarget = 'back-to-build',
    viewport = $('#viewport-size')?.value || 'fit'
  ) {
    const row = state.selected;
    if (!row?.artifact.url) return;
    if (updateUrl && location.hash !== playHash(row))
      try {
        history.pushState(null, '', playHash(row));
      } catch {
        /* The copy button still provides a link when history is unavailable. */
      }
    $('#viewer').classList.add('is-live');
    $('#viewer').style.setProperty('--model-color', modelColor(row));
    $('#viewer-title').textContent = `${row.task_title} · ${modelName(row)}`;
    $('#viewer-content').innerHTML = `
      <div class="live-bar">
        <button id="back-to-build" class="button" aria-label="Back to build details">${icon('arrow-left')} Build</button>
        ${liveModelControl(row)}
        <span class="live-title">${escape(row.task_title)}</span>
        <div class="live-tools">
          ${row.artifact.demo ? `<button id="reset-demo" class="button" title="Discard changes and start a fresh demo">Reset demo</button>` : ''}
          ${liveSetup(row)}${liveGuidance(row)}${liveBuildNotice(row)}
          ${copyLinkButton(row, 'button')}
          <label class="live-size"><span class="sr-only">Preview viewport</span>${viewportSelector()}</label>
        </div>
        <button id="close-live" class="icon-button" aria-label="Close live preview">${icon('x')}</button>
      </div>
      <div id="preview-area" class="preview-area live-area"></div>`;
    $('#viewport-size').value = viewport;
    if (!$('#viewer').open) $('#viewer').showModal();
    const frame = document.createElement('iframe');
    frame.id = 'artifact-frame';
    frame.title = `Live ${row.task_title}`;
    if (row.artifact.demo) frame.setAttribute('sandbox', 'allow-scripts allow-downloads');
    else if (!isolatedArtifact(row))
      frame.setAttribute(
        'sandbox',
        'allow-scripts allow-forms allow-downloads allow-modals allow-pointer-lock allow-popups'
      );
    frame.allow = 'autoplay; fullscreen; clipboard-read; clipboard-write; gamepad';
    frame.referrerPolicy = 'no-referrer';
    frame.src = row.artifact.url;
    $('#preview-area').replaceChildren(frame);
    resizeFrame();
    $('#' + focusTarget).focus();
  }
  document.addEventListener('click', event => {
    document.querySelectorAll('.live-info[open]').forEach(info => {
      if (!info.contains(event.target)) info.open = false;
    });
    const target = event.target.closest('button,[data-view]');
    if (!event.target.closest('.menu-toggle,.rail-links')) setMenu(false);
    if (!target) return;
    if (target.closest('.menu-toggle')) setMenu(target.getAttribute('aria-expanded') !== 'true');
    if (target.matches('.theme-toggle,#toggle-rail')) {
      const root = document.documentElement;
      const theme = target.classList.contains('theme-toggle');
      const key = theme ? 'theme' : 'sidebar';
      const next = theme
        ? root.dataset.theme === 'light'
          ? 'dark'
          : 'light'
        : root.dataset.sidebar === 'closed'
          ? 'open'
          : 'closed';
      root.dataset[key] = next;
      try {
        localStorage.setItem('trial-' + key, next);
      } catch {
        /* Private browsing. */
      }
      reflectAppearance();
      return;
    }
    if (!state.data) return;
    if (target.dataset.view) {
      event.preventDefault();
      if (target.dataset.view === 'gallery' && (state.view === 'gallery' || target.classList.contains('brand'))) {
        resetFilters();
        goHome();
      } else setView(target.dataset.view);
      return;
    }
    if (target.hasAttribute('data-reset')) resetFilters();
    if (target.dataset.browseModel) browseModel(target.dataset.browseModel);
    if (target.id === 'share-selection') copySelectionLink();
    if (target.id === 'compare-models' || target.hasAttribute('data-choose-models')) chooseModels();
    if (target.id === 'clear-comparison') {
      pendingModels = [];
      document.querySelectorAll('#compare-options input').forEach(el => (el.checked = false));
      updateChoice();
    }
    if (target.dataset.removeModel) {
      setComparison(
        state.comparison.filter(key => key !== target.dataset.removeModel),
        state.sharedOnly
      );
      render();
      saveSettings();
    }
    if (target.id === 'random-build') {
      const rows = matchingRuns().filter(row => row.artifact.url);
      if (rows.length) playRun(rows[Math.floor(Math.random() * rows.length)].id);
    }
    if (target.dataset.playRun) playRun(target.dataset.playRun);

    if (target.dataset.openRun) openRun(target.dataset.openRun);
    if (target.dataset.copyRun) copyRunLink(target.dataset.copyRun);
    if (target.dataset.copyTask) copyCategoryLink(target.dataset.copyTask);
    if (target.dataset.copyModel) copyModelLink(target.dataset.copyModel);
    if (target.dataset.openPrompt) openPrompt(target.dataset.openPrompt);
    if (target.dataset.videoPrompt) openPrompt(target.dataset.videoPrompt, true);
    if (target.dataset.watchVideo) openVideo(target.dataset.watchVideo);
    if (target.dataset.copyVideo) copyVideoLink(target.dataset.copyVideo);
    if (target.id === 'close-video') closeVideo();
    if (target.dataset.expandTask) openCategory(target.dataset.expandTask, target, state.view !== 'gallery');
    if (target.dataset.expandModel) openModel(target.dataset.expandModel, target);
    if (target.dataset.shiftModels)
      shiftComparison(target.closest('.prompt-group'), Number(target.dataset.shiftModels));
    if (target.dataset.tab) {
      state.tab = target.dataset.tab;
      renderViewer();
    }
    if (target.id === 'launch-preview' || target.matches('.preview-screen')) launchPreview();
    if (target.id === 'copy-hash') {
      const hash = state.selected?.artifact.sha256;
      if (hash) copyHash(hash);
    }
    if (target.id === 'reset-demo') launchPreview(false, 'reset-demo');
    if (target.id === 'back-to-build') {
      renderViewer();
      clearPlayLink();
      $('#launch-preview')?.focus();
    }
    if (target.id === 'close-live') closeViewer();
    if (target.id === 'close-live-guide' || target.id === 'close-live-setup' || target.id === 'close-live-notice')
      closeLiveInfo();
  });
  filterIDs.forEach(id =>
    $('#' + id).addEventListener(id === 'search' ? 'input' : 'change', () => {
      if (id === 'model-filter') state.comparison = [];
      render();
      saveSettings();
      if (state.view === 'gallery' && $('#filters').getBoundingClientRect().top <= 1)
        $('#filters').scrollIntoView({ block: 'start' });
    })
  );
  $('#compare-dialog').addEventListener('change', event => {
    const input = event.target;
    if (input.closest('.compare-option')) {
      if (input.checked) pendingModels.push(input.value);
      else pendingModels = pendingModels.filter(key => key !== input.value);
    }
    updateChoice();
  });
  $('#compare-dialog').addEventListener('close', event => {
    if (event.target.returnValue !== 'apply' || pendingModels.length < 2) return;
    const shared = $('#shared-only').checked;
    // Keep an explicit prompt choice when the new comparison can display it.
    const task = $('#task-filter').value;
    const available = pendingModels.map(key => state.coverage.get(key)?.has(task));
    if (state.view !== 'gallery' || (shared ? !available.every(Boolean) : !available.some(Boolean)))
      $('#task-filter').value = 'all';
    $('#search').value = '';
    $('#status-filter').value = $('#track-filter').value = 'all';
    setComparison(pendingModels, shared);
    goHome();
  });
  $('#coverage').addEventListener('pointerover', event => {
    if (event.pointerType !== 'touch') showCoverageHint(event.target);
  });
  $('#coverage').addEventListener('focusin', event => {
    const current = $('.matrix [tabindex="0"]');
    if (current) current.tabIndex = -1;
    event.target.tabIndex = 0;
    if (event.target.matches(':focus-visible')) showCoverageHint(event.target);
  });
  $('#coverage').addEventListener('keydown', moveCoverageFocus);
  $('#coverage').addEventListener('pointerleave', () => showCoverageHint());
  $('#coverage').addEventListener('focusout', () => showCoverageHint());
  $('#coverage').addEventListener('click', () => showCoverageHint());
  reflectAppearance();
  document.addEventListener('change', event => {
    if (event.target.id === 'recorded-only' || event.target.id === 'category-recorded-only') {
      setRecordedOnly(event.target.checked);
      if (state.data) render();
      saveSettings();
    }
    if (event.target.id === 'viewport-size') resizeFrame();
    if (event.target.id === 'live-model') switchLiveModel(event.target.value);
    if (event.target.id === 'video-model') openVideo(event.target.value);
  });
  $('#filter-toggle').addEventListener('click', event => {
    const button = event.currentTarget;
    button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
  });
  $('#refresh').addEventListener('click', loadData);
  $('#clear-filters').addEventListener('click', resetFilters);
  $('#close-viewer').addEventListener('click', closeViewer);
  $('#close-category').addEventListener('click', () => closeCategory());
  $('#category-viewer').addEventListener('cancel', event => {
    event.preventDefault();
    closeCategory();
  });
  $('#category-viewer').addEventListener('close', finishCategoryClose);
  $('#close-model').addEventListener('click', () => closeModel());
  $('#model-viewer').addEventListener('cancel', event => {
    event.preventDefault();
    closeModel();
  });
  $('#model-viewer').addEventListener('close', finishModelClose);
  $('#viewer').addEventListener('close', finishViewerClose);
  $('#viewer').addEventListener('cancel', event => {
    event.preventDefault();
    if (!closeLiveInfo()) closeViewer();
  });
  $('#video-viewer').addEventListener('cancel', event => {
    event.preventDefault();
    closeVideo();
  });
  $('#video-viewer').addEventListener('close', () => {
    if (!$('#video-viewer').open) {
      $('#video-stage').replaceChildren();
      state.video = null;
    }
  });
  $('#close-prompt').addEventListener('click', () => $('#prompt-dialog').close());
  $('#prompt-dialog').addEventListener('close', () => {
    state.promptToken++;
  });
  $('#copy-prompt').addEventListener('click', copyPrompt);
  document.addEventListener('keydown', event => {
    if (event.target.matches('[data-tab]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      const tabs = [...document.querySelectorAll('[data-tab]:not([hidden])')];
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const next =
        event.key === 'Home'
          ? tabs[0]
          : event.key === 'End'
            ? tabs.at(-1)
            : tabs[(tabs.indexOf(event.target) + delta + tabs.length) % tabs.length];
      event.preventDefault();
      next.click();
      next.focus();
      return;
    }
    if (event.key === 'Escape') showCoverageHint();
    if (event.key === 'Escape' && $('.menu-toggle').getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      $('.menu-toggle').focus();
      return;
    }
    if (
      event.target.matches('#cards .group-builds') &&
      ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)
    ) {
      event.preventDefault();
      const group = event.target.closest('.prompt-group');
      if (event.key === 'Home' || event.key === 'End') positionComparison(group, event.key === 'Home' ? 0 : Infinity);
      else shiftComparison(group, event.key === 'ArrowRight' ? 1 : -1);
    }
    if (event.key === 'Escape' && $('#viewer').open && closeLiveInfo()) {
      event.preventDefault();
      return;
    }
    if (
      event.key === '/' &&
      !$('#filters').hidden &&
      !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) &&
      !$('#viewer').open &&
      !$('#category-viewer').open &&
      !$('#model-viewer').open &&
      !$('#prompt-dialog').open &&
      !$('#video-viewer').open &&
      !$('#compare-dialog').open
    ) {
      event.preventDefault();
      $('#search').focus();
    }
  });
  $('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    $('#main').focus();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  window.addEventListener('hashchange', () => followRoute());
  document.addEventListener(
    'scroll',
    event => {
      if (state.view === 'models' && !$('#coverage-tip').hidden) {
        const focus = $('#coverage [data-label]:focus-visible');
        showCoverageHint(focus);
      }
      if (event.target.matches?.('.group-builds')) updateComparison(event.target.closest('.prompt-group'));
    },
    true
  );
  let comparisonResize;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(comparisonResize);
    comparisonResize = requestAnimationFrame(() =>
      document.querySelectorAll('.prompt-group').forEach(updateComparison)
    );
  });
  window.addEventListener('blur', () => {
    if (document.activeElement === $('#artifact-frame')) {
      document.querySelectorAll('.live-info[open]').forEach(info => (info.open = false));
    }
  });
  loadData();
})();
