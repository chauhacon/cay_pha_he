const chartPanel = document.querySelector('#tree-panel');
const orientationControls = document.querySelector('#tree-orientation');
const fitButton = document.querySelector('#tree-fit');
const fullscreenButton = document.querySelector('#tree-fullscreen');
const status = document.querySelector('#tree-status');
const help = document.querySelector('#tree-help');

function setupFullscreen(resizeTree) {
  let changingFullscreen = false;

  function updateFullscreen() {
    const fullscreen = document.fullscreenElement === chartPanel || chartPanel.classList.contains('is-expanded');
    const label = fullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình';
    fullscreenButton.setAttribute('aria-label', label);
    fullscreenButton.title = label;
    resizeTree();
  }

  function setExpanded(expanded) {
    chartPanel.classList.toggle('is-expanded', expanded);
    updateFullscreen();
  }

  chartPanel.addEventListener('fullscreenchange', updateFullscreen);
  fullscreenButton.addEventListener('click', async () => {
    if (changingFullscreen) return;
    if (chartPanel.classList.contains('is-expanded')) {
      setExpanded(false);
      return;
    }

    changingFullscreen = true;
    try {
      if (document.fullscreenElement === chartPanel) {
        await document.exitFullscreen();
      } else if (document.fullscreenEnabled && chartPanel.requestFullscreen) {
        await chartPanel.requestFullscreen();
      } else {
        setExpanded(true);
      }
    } catch (error) {
      if (document.fullscreenElement === chartPanel) {
        console.error(error);
      } else {
        setExpanded(true);
      }
    } finally {
      changingFullscreen = false;
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && chartPanel.classList.contains('is-expanded')) {
      setExpanded(false);
      fullscreenButton.focus();
    }
  });
}

async function loadTree() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) throw new Error('Family tree data could not be loaded.');
    const people = await response.json();
    if (!Array.isArray(people) || people.length === 0) {
      throw new Error('Family tree data is empty or invalid.');
    }

    chartPanel.hidden = false;
    const transitionTime = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 500;
    const chart = f3.createChart('#FamilyChart', people)
      .setTransitionTime(transitionTime)
      .setCardXSpacing(360)
      .setCardYSpacing(150)
      .setSingleParentEmptyCard(true, { label: 'Chưa rõ' });

    let treePosition = 'main_to_middle';
    chart.setCard(f3.CardHtml)
      .setCardDisplay([['name'], []])
      .setCardDim({ width: 270, height: 85 })
      .setMiniTree(true)
      .setStyle('imageRect')
      .setOnCardClick((_event, person) => {
        if (person.data.to_add) return;
        chart.updateMainId(person.data.id);
        treePosition = 'main_to_middle';
        chart.updateTree({ tree_position: treePosition });
      })
      .setOnHoverPathToMain();

    function showOrientation(orientation, animate = true) {
      if (orientation === 'horizontal') {
        chart.setOrientationHorizontal();
      } else {
        chart.setOrientationVertical();
      }
      treePosition = 'main_to_middle';
      chart.updateTree({
        initial: false,
        tree_position: treePosition,
        transition_time: animate ? transitionTime : 0,
      });
      for (const button of orientationControls.querySelectorAll('button')) {
        button.setAttribute('aria-pressed', String(button.dataset.orientation === orientation));
      }
    }

    const preference = new URLSearchParams(window.location.search).get('orientation');
    showOrientation(preference === 'horizontal' ? 'horizontal' : 'vertical', false);
    const rootId = chart.getMainDatum().id;

    orientationControls.addEventListener('click', event => {
      const button = event.target.closest('button[data-orientation]');
      if (!button || button.getAttribute('aria-pressed') === 'true') return;
      showOrientation(button.dataset.orientation);
    });
    fitButton.addEventListener('click', () => {
      chart.updateMainId(rootId);
      treePosition = 'fit';
      chart.updateTree({ tree_position: treePosition });
    });
    setupFullscreen(() => chart.updateTree({ tree_position: treePosition, transition_time: 0 }));

    status.hidden = true;
    help.hidden = false;
  } catch (error) {
    chartPanel.hidden = true;
    status.textContent = 'Không thể tải cây phả hệ. Vui lòng tải lại trang.';
    console.error(error);
  }
}

loadTree();
