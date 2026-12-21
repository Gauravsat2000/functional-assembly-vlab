/* Shared Shell Script: Sidebar toggle + Quiz grading */
(function () {
  const toggleBtn = document.getElementById("menu-toggle");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      document.body.classList.toggle("nav-hidden");
    });
  }

  const quizForm = document.getElementById("quiz");
  if (quizForm) {
    const scoreEl = document.getElementById("score");
    const resetBtn = document.getElementById("quiz-reset");

    quizForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const fieldsets = quizForm.querySelectorAll("fieldset");
      let correct = 0;

      fieldsets.forEach((fs, idx) => {
        const answer = fs.dataset.answer;
        const explanation = fs.dataset.explain || "";
        const selected = fs.querySelector(`input[name="q${idx + 1}"]:checked`);
        const fb = fs.querySelector(".feedback");
        if (!fb) return;

        if (selected && selected.value === answer) {
          correct++;
          fb.className = "feedback ok";
          fb.textContent = "Correct. " + explanation;
        } else {
          fb.className = "feedback err";
          fb.textContent = "Incorrect. " + explanation;
        }
      });

      if (scoreEl) {
        scoreEl.textContent = `Score: ${correct} / ${fieldsets.length}`;
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        quizForm.reset();
        quizForm.querySelectorAll(".feedback").forEach((fb) => {
          fb.className = "feedback";
          fb.textContent = "";
        });
        if (scoreEl) scoreEl.textContent = "";
      });
    }
  }
})();
