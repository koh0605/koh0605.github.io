(() => {
  const boxes = document.querySelectorAll("[data-read-article]");
  if (!boxes.length) return;

  const tokenKey = "kohshoko-reader-token";
  let voterToken = localStorage.getItem(tokenKey);
  if (!voterToken) {
    voterToken = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    localStorage.setItem(tokenKey, voterToken);
  }

  boxes.forEach((box) => {
    const articleId = box.dataset.readArticle;
    const button = box.querySelector("button");
    const countEl = box.querySelector("[data-read-count]");
    const thanksEl = box.querySelector("[data-read-thanks]");
    const pressedKey = `kohshoko-read:${articleId}`;
    let pressed = localStorage.getItem(pressedKey) === "1";
    let thanksTimer;

    const render = (count) => {
      button.setAttribute("aria-pressed", String(pressed));
      button.textContent = pressed ? "読んだ" : "読んだ";
      if (typeof count === "number") countEl.textContent = `${count}人が読んだ`;
    };

    const showThanks = () => {
      thanksEl.textContent = "ありがとう。読んでもらえたことが、次を書く励みになります。";
      clearTimeout(thanksTimer);
      thanksTimer = setTimeout(() => { thanksEl.textContent = ""; }, 3500);
    };

    render();
    fetch(`/api/read/${articleId}`, { headers: { accept: "application/json" } })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => render(data.count))
      .catch(() => { countEl.textContent = ""; });

    button.addEventListener("click", async () => {
      if (button.disabled) return;
      button.disabled = true;
      const nextPressed = !pressed;
      try {
        const response = await fetch(`/api/read/${articleId}`, {
          method: nextPressed ? "POST" : "DELETE",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({ voterToken }),
        });
        if (!response.ok) throw new Error("read counter failed");
        const data = await response.json();
        pressed = Boolean(data.counted);
        localStorage.setItem(pressedKey, pressed ? "1" : "0");
        render(data.count);
        if (pressed) showThanks();
      } catch {
        thanksEl.textContent = "いまは数えられませんでした。";
      } finally {
        button.disabled = false;
      }
    });
  });
})();
