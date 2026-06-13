(() => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    function setupMenu() {
        const toggle = $('.menu-toggle');
        const panel = $('.mobile-panel');
        if (!toggle || !panel) {
            return;
        }
        toggle.addEventListener('click', () => {
            panel.classList.toggle('open');
        });
    }

    function setupHero() {
        const hero = $('.hero-carousel');
        if (!hero) {
            return;
        }
        const slides = $$('.hero-slide', hero);
        const dots = $$('.hero-dot', hero);
        const arrows = $$('.hero-arrow', hero);
        if (!slides.length) {
            return;
        }
        let index = Math.max(0, slides.findIndex((slide) => slide.classList.contains('active')));
        let timer = null;
        const show = (next) => {
            index = (next + slides.length) % slides.length;
            slides.forEach((slide, i) => slide.classList.toggle('active', i === index));
            dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
        };
        const restart = () => {
            if (timer) {
                clearInterval(timer);
            }
            timer = setInterval(() => show(index + 1), 5800);
        };
        dots.forEach((dot) => {
            dot.addEventListener('click', () => {
                show(Number(dot.dataset.target || 0));
                restart();
            });
        });
        arrows.forEach((arrow) => {
            arrow.addEventListener('click', () => {
                show(index + (arrow.dataset.dir === 'prev' ? -1 : 1));
                restart();
            });
        });
        show(index);
        restart();
    }

    function setupSearch() {
        const indexData = typeof SITE_SEARCH_INDEX !== 'undefined' ? SITE_SEARCH_INDEX : [];
        $$('.site-search').forEach((form) => {
            const input = $('input[type="search"]', form);
            const panel = $('.search-panel', form);
            if (!input || !panel) {
                return;
            }
            const render = () => {
                const query = input.value.trim().toLowerCase();
                if (!query) {
                    panel.classList.remove('open');
                    panel.innerHTML = '';
                    return;
                }
                const matches = indexData.filter((item) => {
                    return item.t.toLowerCase().includes(query)
                        || item.r.toLowerCase().includes(query)
                        || item.g.toLowerCase().includes(query)
                        || item.y.toLowerCase().includes(query);
                }).slice(0, 10);
                panel.innerHTML = matches.map((item) => {
                    return `<a href="${item.u}" role="option"><strong>${item.t}</strong><span>${item.r} · ${item.k} · ${item.y} · ${item.g}</span></a>`;
                }).join('') || '<span class="no-result">没有找到匹配的影片</span>';
                panel.classList.add('open');
            };
            input.addEventListener('input', render);
            input.addEventListener('focus', render);
            form.addEventListener('submit', (event) => {
                const query = input.value.trim().toLowerCase();
                const first = indexData.find((item) => {
                    return item.t.toLowerCase().includes(query)
                        || item.r.toLowerCase().includes(query)
                        || item.g.toLowerCase().includes(query)
                        || item.y.toLowerCase().includes(query);
                });
                if (first) {
                    event.preventDefault();
                    window.location.href = first.u;
                }
            });
            document.addEventListener('click', (event) => {
                if (!form.contains(event.target)) {
                    panel.classList.remove('open');
                }
            });
        });
    }

    function setupFilters() {
        const section = $('.filter-section');
        if (!section) {
            return;
        }
        const input = $('.page-filter-input', section);
        const selects = $$('.page-filter-select', section);
        const cards = $$('.movie-card', section);
        const empty = $('.empty-state', section);
        const apply = () => {
            const text = input ? input.value.trim().toLowerCase() : '';
            const filters = Object.fromEntries(selects.map((select) => [select.dataset.filter, select.value]));
            let visible = 0;
            cards.forEach((card) => {
                const search = (card.dataset.search || '').toLowerCase();
                const year = card.dataset.year || '';
                const type = card.dataset.type || '';
                const okText = !text || search.includes(text);
                const okYear = !filters.year || year === filters.year;
                const okType = !filters.type || type === filters.type;
                const show = okText && okYear && okType;
                card.hidden = !show;
                if (show) {
                    visible += 1;
                }
            });
            if (empty) {
                empty.hidden = visible !== 0;
            }
        };
        if (input) {
            input.addEventListener('input', apply);
        }
        selects.forEach((select) => select.addEventListener('change', apply));
        apply();
    }

    function setupPlayers() {
        $$('.video-shell').forEach((shell) => {
            const video = $('.media-video', shell);
            const playButton = $('.video-play-button', shell);
            const toggleButton = $('.video-toggle', shell);
            const muteButton = $('.video-mute', shell);
            const fullscreenButton = $('.video-fullscreen', shell);
            const source = shell.dataset.m3u8 || '';
            let ready = false;
            let hls = null;

            const attach = () => {
                if (ready || !video || !source) {
                    return;
                }
                if (typeof Hls !== 'undefined' && Hls.isSupported()) {
                    hls = new Hls({ enableWorker: true, lowLatencyMode: true });
                    hls.loadSource(source);
                    hls.attachMedia(video);
                } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
                    video.src = source;
                }
                ready = true;
            };

            const play = () => {
                attach();
                const action = video.play();
                if (action && typeof action.catch === 'function') {
                    action.catch(() => {
                        shell.classList.remove('playing');
                    });
                }
            };

            const toggle = () => {
                if (!video) {
                    return;
                }
                if (video.paused) {
                    play();
                } else {
                    video.pause();
                }
            };

            if (playButton) {
                playButton.addEventListener('click', toggle);
            }
            if (toggleButton) {
                toggleButton.addEventListener('click', toggle);
            }
            if (video) {
                video.addEventListener('click', toggle);
                video.addEventListener('play', () => {
                    shell.classList.add('playing');
                    if (toggleButton) {
                        toggleButton.textContent = '暂停';
                    }
                });
                video.addEventListener('pause', () => {
                    shell.classList.remove('playing');
                    if (toggleButton) {
                        toggleButton.textContent = '播放';
                    }
                });
            }
            if (muteButton && video) {
                muteButton.addEventListener('click', () => {
                    video.muted = !video.muted;
                    muteButton.textContent = video.muted ? '取消静音' : '静音';
                });
            }
            if (fullscreenButton) {
                fullscreenButton.addEventListener('click', () => {
                    if (document.fullscreenElement) {
                        document.exitFullscreen();
                    } else {
                        shell.requestFullscreen();
                    }
                });
            }
            window.addEventListener('beforeunload', () => {
                if (hls) {
                    hls.destroy();
                }
            });
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        setupMenu();
        setupHero();
        setupSearch();
        setupFilters();
        setupPlayers();
    });
})();
