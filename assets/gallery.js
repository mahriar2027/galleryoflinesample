(function () {
  const galleryId = document.body.dataset.galleryId;
  const STORAGE_KEY_FAVS = "gallery-favs-" + galleryId;
  const STORAGE_KEY_NOTES = "gallery-notes-" + galleryId;

  let favs = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_FAVS) || "[]"));
  let notes = JSON.parse(localStorage.getItem(STORAGE_KEY_NOTES) || "{}");
  let compareSelection = new Set();

  let currentIndex = 0;
  let isCompareMode = false;
  let isMultiCompareMode = false;

  const countEl = document.getElementById("fav-count");
  const items = Array.from(document.querySelectorAll(".g-item"));

  // Elements
  const lb = document.getElementById("lightbox");
  const lbStage = document.getElementById("lb-stage");
  const lbMultiStage = document.getElementById("lb-multi-stage");
  const lbFooter = document.getElementById("lb-footer");
  const lbNavs = [document.getElementById("lb-prev"), document.getElementById("lb-next")];

  const lbImg1 = document.getElementById("lb-img");
  const lbImg2 = document.getElementById("lb-img-compare");
  const wrapper2 = document.getElementById("lb-wrapper-2");

  const lbFav1 = document.getElementById("lb-fav-1");
  const lbFav2 = document.getElementById("lb-fav-2");

  const compareBtn = document.getElementById("lb-compare-btn");
  const toolbarCompareBtn = document.getElementById("btn-compare-mode");
  const lbComment = document.getElementById("lb-comment");

  function refreshCount() {
    countEl.textContent = favs.size + " selected";
    toolbarCompareBtn.textContent = `Compare Selected (${compareSelection.size})`;
    toolbarCompareBtn.disabled = compareSelection.size < 2;
  }

  function updateHeartUI(idx, btn) {
    if (!btn) return;
    if (favs.has(String(idx))) {
      btn.textContent = "♥";
      btn.classList.add("is-active");
    } else {
      btn.textContent = "♡";
      btn.classList.remove("is-active");
    }
  }

  function updateGridHeart(idx) {
    const btn = items[idx].querySelector(".g-fav");
    if (favs.has(String(idx))) btn.classList.add("is-active");
    else btn.classList.remove("is-active");
  }

  function toggleFav(idx) {
    if (idx < 0 || idx >= items.length) return;
    const key = String(idx);
    if (favs.has(key)) favs.delete(key);
    else favs.add(key);

    localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify([...favs]));
    refreshCount();
    updateGridHeart(idx);

    if (isMultiCompareMode) {
      const favBtns = lbMultiStage.querySelectorAll(".g-lb-fav");
      favBtns.forEach(btn => {
        if (btn.dataset.index === String(idx)) updateHeartUI(idx, btn);
      });
    } else {
      if (currentIndex === idx) updateHeartUI(idx, lbFav1);
      if (currentIndex + 1 === idx) updateHeartUI(idx, lbFav2);
    }
  }

  // --- Multi-Compare Logic ---
  items.forEach((item, idx) => {
    item.querySelector(".g-compare-check").addEventListener("click", (e) => {
      e.stopPropagation();
      const key = String(idx);
      if (compareSelection.has(key)) {
        compareSelection.delete(key);
        item.classList.remove("selected-for-compare");
        item.querySelector(".g-compare-check").textContent = "+";
      } else {
        if (compareSelection.size >= 4) {
          alert("You can select a maximum of 4 images to compare.");
          return;
        }
        compareSelection.add(key);
        item.classList.add("selected-for-compare");
        item.querySelector(".g-compare-check").textContent = "✓";
      }
      refreshCount();
    });
  });

  toolbarCompareBtn.addEventListener("click", () => {
    if (compareSelection.size >= 2) openMultiCompare();
  });

  function openMultiCompare() {
    isMultiCompareMode = true;
    isCompareMode = false;

    lbStage.style.display = "none";
    lbNavs.forEach(nav => nav.style.display = "none");
    lbFooter.style.display = "none";

    lbMultiStage.style.display = "flex";
    lbMultiStage.innerHTML = "";

    const selectedIndices = Array.from(compareSelection).map(Number).sort((a, b) => a - b);
    selectedIndices.forEach(idx => {
      const item = items[idx];
      const fullSrc = item.dataset.full;

      const wrapper = document.createElement("div");
      wrapper.className = "g-lb-img-wrapper";

      wrapper.addEventListener("click", () => {
        const isCurrentlyZoomed = wrapper.classList.contains("zoomed");
        lbMultiStage.querySelectorAll(".g-lb-img-wrapper").forEach(w => w.classList.remove("zoomed"));
        if (!isCurrentlyZoomed) wrapper.classList.add("zoomed");
      });

      const img = document.createElement("img");
      img.src = fullSrc;

      const favBtn = document.createElement("button");
      favBtn.className = "g-lb-fav";
      favBtn.dataset.index = String(idx);
      updateHeartUI(idx, favBtn);

      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFav(idx);
      });

      wrapper.appendChild(img);
      wrapper.appendChild(favBtn);
      lbMultiStage.appendChild(wrapper);
    });

    lb.hidden = false;
  }

  // --- Single Lightbox Logic ---
  function loadImageToLightbox(index) {
    if (index < 0) index = 0;
    if (index >= items.length) index = items.length - 1;
    currentIndex = index;

    lbImg1.src = items[currentIndex].dataset.full;
    updateHeartUI(currentIndex, lbFav1);

    // مدیریت نمایش/مخفی کردن دکمه‌های ناوبری
    const btnPrev = document.getElementById("lb-prev");
    const btnNext = document.getElementById("lb-next");

    if (currentIndex === 0) {
      btnPrev.style.display = "none";
    } else {
      btnPrev.style.display = "block";
    }

    if (currentIndex === items.length - 1) {
      btnNext.style.display = "none";
    } else {
      btnNext.style.display = "block";
    }

    if (isCompareMode) {
      if (currentIndex + 1 < items.length) {
        lbImg2.src = items[currentIndex + 1].dataset.full;
        wrapper2.style.display = "flex";
        updateHeartUI(currentIndex + 1, lbFav2);
        compareBtn.textContent = "Single View";
      } else {
        wrapper2.style.display = "none";
        compareBtn.textContent = "Single View";
        alert("This is the last photo.");
        isCompareMode = false;
        // اگر مقایسه لغو شد، دکمه بعدی را دوباره بررسی کن
        if (currentIndex === items.length - 1) btnNext.style.display = "none";
      }
    } else {
      wrapper2.style.display = "none";
      compareBtn.textContent = "Compare with Next";
    }

    lbComment.value = notes[currentIndex] || "";
  }

  function openLightbox(index) {
    isCompareMode = false;
    isMultiCompareMode = false;

    lbMultiStage.style.display = "none";
    lbStage.style.display = "flex";
    // خط زیر را حذف کنید:
    // lbNavs.forEach(nav => nav.style.display = "block");
    lbFooter.style.display = "flex";

    loadImageToLightbox(index);
    lb.hidden = false;
  }

  function closeLightbox() {
    lb.hidden = true;
    lbImg1.src = "";
    lbImg2.src = "";
    lbMultiStage.innerHTML = "";
  }

  items.forEach((item, idx) => {
    item.querySelector(".g-fav").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFav(idx);
    });
    item.addEventListener("click", (e) => {
      if (!e.target.classList.contains('g-compare-check') && !e.target.classList.contains('g-fav')) {
        openLightbox(idx);
      }
    });
  });

  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => {
    if (isCompareMode) isCompareMode = false;
    loadImageToLightbox(currentIndex - 1);
  });
  document.getElementById("lb-next").addEventListener("click", () => {
    if (isCompareMode) isCompareMode = false;
    loadImageToLightbox(currentIndex + 1);
  });

  lbFav1.addEventListener("click", () => toggleFav(currentIndex));
  lbFav2.addEventListener("click", () => toggleFav(currentIndex + 1));

  compareBtn.addEventListener("click", () => {
    if (!isCompareMode && currentIndex + 1 >= items.length) {
      alert("This is the last photo. No next photo to compare.");
      return;
    }
    isCompareMode = !isCompareMode;
    loadImageToLightbox(currentIndex);
  });

  lbComment.addEventListener("input", () => {
    notes[currentIndex] = lbComment.value;
    localStorage.setItem(STORAGE_KEY_NOTES, JSON.stringify(notes));
  });

  document.addEventListener("keydown", (e) => {
    if (lb.hidden || isMultiCompareMode) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") {
      if (isCompareMode) isCompareMode = false;
      loadImageToLightbox(currentIndex - 1);
    }
    if (e.key === "ArrowRight") {
      if (isCompareMode) isCompareMode = false;
      loadImageToLightbox(currentIndex + 1);
    }
  });

  // --- Export Logic ---
  document.getElementById("export-favs").addEventListener("click", () => {
    if (favs.size === 0) {
      alert("You haven't selected any photos yet.");
      return;
    }

    let outputText = "=== Selected Photos & Comments ===\n\n";
    const sortedFavs = Array.from(favs).map(Number).sort((a, b) => a - b);

    sortedFavs.forEach(idx => {
      const img = items[idx].querySelector("img");
      const name = img ? img.alt : `Image ${idx}`;
      outputText += `[Selected] ${name}\n`;

      if (notes[idx] && notes[idx].trim() !== "") {
        outputText += `  General Comment: ${notes[idx].trim()}\n`;
      }
      outputText += "\n";
    });

    const blob = new Blob([outputText], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "selections_and_comments.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // --- بارگذاری اولیه قلب‌ها از حافظه ---
  // این حلقه باعث می‌شود قلب عکس‌هایی که قبلا لایک شده‌اند، در گرید اصلی هم قرمز شوند
  items.forEach((item, idx) => {
    if (favs.has(String(idx))) {
      const btn = item.querySelector(".g-fav");
      if (btn) {
        btn.classList.add("is-active");
        btn.textContent = "♥";
      }
    }
  });

  refreshCount();
})();