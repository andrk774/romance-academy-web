// Time spent outside the page is not playing time.
globalThis.PageLifecycle = {
  clock(doc, now = () => performance.now()) {
    let hiddenAt = doc.hidden ? now() : null, skipped = 0;
    function changed() {
      if (doc.hidden && hiddenAt === null) hiddenAt = now();
      if (!doc.hidden && hiddenAt !== null) { skipped += now() - hiddenAt; hiddenAt = null; }
    }
    doc.addEventListener('visibilitychange', changed);
    return { now: () => (hiddenAt === null ? now() : hiddenAt) - skipped,
      close: () => doc.removeEventListener('visibilitychange', changed) };
  }
};
