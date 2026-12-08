/* ==========================================================================
   Bernal Editorial — interações da landing page
   ========================================================================== */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // — Formulário de contato: envia para o e-mail da professora via FormSubmit —
  // Na primeira mensagem, o FormSubmit manda um e-mail de ativação para
  // profclaudiabernava@gmail.com; só depois de confirmar o link as mensagens passam a chegar.
  const CONTACT_ENDPOINT = 'https://formsubmit.co/ajax/profclaudiabernava@gmail.com';

  const form = document.getElementById('contact-form');
  const success = document.getElementById('contact-success');
  const resetButton = document.getElementById('contact-reset');
  const errorBox = document.getElementById('contact-error');
  const submitButton = document.getElementById('contact-submit');

  if (form && success && resetButton) {
    const submitLabel = submitButton ? submitButton.textContent : '';

    const setSending = (sending) => {
      if (!submitButton) return;
      submitButton.disabled = sending;
      submitButton.textContent = sending ? 'Enviando…' : submitLabel;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (errorBox) errorBox.hidden = true;

      const data = new FormData(form);
      const nome = String(data.get('nome') || '').trim();
      const email = String(data.get('email') || '').trim();
      const assunto = String(data.get('assunto') || '').trim();
      const mensagem = String(data.get('mensagem') || '').trim();

      const payload = {
        Nome: nome,
        'E-mail': email,
        Assunto: assunto || '(sem assunto)',
        Mensagem: mensagem,
        _subject: 'Contato pelo site' + (assunto ? ': ' + assunto : ` — ${nome}`),
        _replyto: email,
        _template: 'table',
        _captcha: 'false',
        _honey: String(data.get('_honey') || '')
      };

      setSending(true);
      try {
        const response = await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || String(result.success) !== 'true') {
          throw new Error(result.message || 'Falha no envio');
        }

        form.hidden = true;
        success.hidden = false;
        resetButton.focus();
      } catch (error) {
        if (errorBox) errorBox.hidden = false;
      } finally {
        setSending(false);
      }
    });

    resetButton.addEventListener('click', () => {
      form.reset();
      success.hidden = true;
      form.hidden = false;
      form.querySelector('input:not([name="_honey"])')?.focus();
    });
  }

  // — Destaca no menu a seção visível —
  const navLinks = document.querySelectorAll('.nav__link');
  // Só os links internos (#secao) entram aqui; links para outras páginas são ignorados
  const sections = [...navLinks]
    .map((link) => link.getAttribute('href'))
    .filter((href) => href.startsWith('#'))
    .map((href) => document.querySelector(href))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach((section) => sectionObserver.observe(section));
  }

  // — Animação de entrada dos blocos —
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // — Catálogo de livros: a miniatura clicada vira o livro em destaque —
  const stage = document.getElementById('book-stage');
  const catalogItems = document.querySelectorAll('[data-book-target]');

  if (stage && catalogItems.length) {
    const showBook = (id) => {
      const next = stage.querySelector(`[data-book-id="${id}"]`);
      if (!next) return;

      catalogItems.forEach((item) => {
        item.setAttribute('aria-pressed', String(item.dataset.bookTarget === id));
      });

      if (next.hidden) {
        stage.querySelectorAll('[data-book-id]').forEach((book) => { book.hidden = book !== next; });
        next.classList.remove('is-entering');
        void next.offsetWidth; // reinicia a animação de entrada
        next.classList.add('is-entering');
      }

      // Leva o destaque para a tela, se estiver fora de vista
      const top = stage.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.5) {
        stage.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      }
    };

    catalogItems.forEach((item) => {
      item.addEventListener('click', () => showBook(item.dataset.bookTarget));
    });
  }

  // — Cards de curso: viram como uma carta e mostram "Em breve" no verso —
  document.querySelectorAll('[data-flip-card]').forEach((card) => {
    const front = card.querySelector('.course-card__front');
    const back = card.querySelector('.course-card__back');
    const cta = card.querySelector('.course-card__cta');
    const returnButton = card.querySelector('.course-card__return');
    const backFocusables = back.querySelectorAll('a, button');

    const setFlipped = (flipped, moveFocus) => {
      card.classList.toggle('is-flipped', flipped);
      front.setAttribute('aria-hidden', String(flipped));
      back.setAttribute('aria-hidden', String(!flipped));
      cta.tabIndex = flipped ? -1 : 0;
      cta.setAttribute('aria-expanded', String(flipped));
      backFocusables.forEach((el) => { el.tabIndex = flipped ? 0 : -1; });
      if (moveFocus) (flipped ? returnButton : cta)?.focus({ preventScroll: true });
    };

    card.addEventListener('click', (event) => {
      if (event.target.closest('a')) return; // links do verso navegam normalmente
      const fromKeyboard = event.detail === 0;
      setFlipped(!card.classList.contains('is-flipped'), fromKeyboard);
    });

    card.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && card.classList.contains('is-flipped')) setFlipped(false, true);
    });
  });

  // — Página Livros: abas de filtro por editora —
  const shopTabs = document.querySelectorAll('.shop__tab');
  const products = document.querySelectorAll('.product');

  shopTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.filter;
      shopTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      products.forEach((product) => {
        product.hidden = filter !== 'todos' && product.dataset.publisher !== filter;
      });
    });
  });

  // — Página Livros: modal com as opções de compra do livro clicado —
  const modal = document.getElementById('book-modal');

  if (modal && typeof modal.showModal === 'function') {
    const modalCover = modal.querySelector('.modal__cover');
    const modalTitle = modal.querySelector('.modal__title');
    const modalDetails = modal.querySelector('.modal__details');

    products.forEach((product) => {
      const opener = product.querySelector('.product__open');
      const details = product.querySelector('.product__details');
      if (!opener || !details) return;

      opener.addEventListener('click', () => {
        const cover = product.querySelector('.product__cover').cloneNode(true);
        cover.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
        modalCover.replaceChildren(cover);
        modalTitle.textContent = product.querySelector('.product__title').textContent.replace(/\s+/g, ' ').trim();
        modalDetails.replaceChildren(details.content.cloneNode(true));
        modal.showModal();
      });
    });

    modal.querySelector('.modal__close').addEventListener('click', () => modal.close());

    // Clique fora da caixa (no fundo escuro) fecha o modal
    modal.addEventListener('click', (event) => {
      if (event.target === modal) modal.close();
    });
  }

  // — Ano atual no rodapé —
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
