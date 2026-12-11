import {
  eventTypes, isValidEvent, lunarDate, monthStart, nextOccurrence, solarDate, todayInVietnam,
} from './calendar.js';

const calendar = document.querySelector('#calendar');
const calendarMode = document.querySelector('#calendar-mode');
const calendarMonth = document.querySelector('#calendar-month');
const calendarDays = document.querySelector('#calendar-days');
const calendarDetails = document.querySelector('#calendar-details');
const upcomingEvents = document.querySelector('#upcoming-events');
const datesStatus = document.querySelector('#dates-status');

const today = todayInVietnam();
let mode = 'solar';
let visibleMonth = monthStart(today, mode);
let selectedDay = today;
let events = [];

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function formatSolar(date) {
  return `${date.day}/${date.month}/${date.year} dương lịch`;
}

function formatLunar(date) {
  const qualifier = date.leap ? ' (tháng nhuận)' : '';
  return `${date.day}/${date.month}/${date.year} âm lịch${qualifier}`;
}

function displayEvent(event, dayNumber) {
  const solar = solarDate(dayNumber);
  const lunar = lunarDate(dayNumber);
  const item = element('li', '', 'event');
  const dateBadge = element('time', '', 'event-date');
  dateBadge.dateTime = [solar.year, solar.month, solar.day]
    .map(part => String(part).padStart(2, '0')).join('-');
  dateBadge.setAttribute('aria-label', formatSolar(solar));
  dateBadge.append(element('strong', solar.day), element('span', `THÁNG ${solar.month}`));

  const text = document.createElement('div');
  const daysAway = dayNumber - today;
  text.append(
    element('span', eventTypes.get(event.type), 'event-type'),
    element('h3', event.title),
    element('p', `${formatSolar(solar)} · ${formatLunar(lunar)}`),
  );
  if (event.notes) text.append(element('p', event.notes));
  text.append(element('p', daysAway === 0 ? 'Hôm nay' : `Còn ${daysAway} ngày`, 'event-countdown'));
  item.append(dateBadge, text);
  return item;
}

function eventsInRange(start, end) {
  return events.flatMap(event => {
    const day = nextOccurrence(event, start);
    return day !== null && day < end ? [{ event, day }] : [];
  }).sort((first, second) => first.day - second.day);
}

function showUpcoming() {
  const upcoming = eventsInRange(today, Infinity);
  upcomingEvents.replaceChildren(...upcoming.map(({ event, day }) => displayEvent(event, day)));
  upcomingEvents.hidden = upcoming.length === 0;
}

function renderMonth(focusDay = false) {
  const isLunar = mode === 'lunar';
  const solarStart = solarDate(visibleMonth);
  const heading = isLunar ? lunarDate(visibleMonth) : solarStart;
  const nextMonth = monthStart(visibleMonth + 31, mode);
  const qualifier = isLunar && heading.leap ? ' nhuận' : '';
  calendarMonth.textContent = `Tháng ${heading.month}${qualifier} / ${heading.year}`;

  const monthEvents = new Map();
  for (const occurrence of eventsInRange(visibleMonth, nextMonth)) {
    const matches = monthEvents.get(occurrence.day) ?? [];
    matches.push(occurrence);
    monthEvents.set(occurrence.day, matches);
  }

  const cells = [];
  const blankCells = (solarStart.weekday + 6) % 7;
  for (let index = 0; index < blankCells; index += 1) {
    const placeholder = document.createElement('span');
    placeholder.setAttribute('aria-hidden', 'true');
    cells.push(placeholder);
  }

  let activeButton;
  for (let day = visibleMonth; day < nextMonth; day += 1) {
    const solar = solarDate(day);
    const lunar = lunarDate(day);
    const primary = isLunar ? lunar : solar;
    const secondary = isLunar ? solar : lunar;
    const count = monthEvents.get(day)?.length ?? 0;
    const button = element('button', '', 'calendar-day');
    button.type = 'button';
    button.dataset.day = day;
    button.setAttribute('aria-label', `${formatSolar(solar)}, ${formatLunar(lunar)}${count ? `, ${count} sự kiện` : ''}`);
    button.setAttribute('aria-pressed', String(day === selectedDay));
    if (day === today) button.setAttribute('aria-current', 'date');
    if (count) button.classList.add('has-events');
    button.append(
      element('span', primary.day),
      element('span', secondary.day === 1 ? `1/${secondary.month}` : secondary.day, 'alternate-day'),
    );
    if (day === selectedDay) activeButton = button;
    cells.push(button);
  }
  calendarDays.replaceChildren(...cells);
  if (focusDay) activeButton?.focus();

  const date = selectedDay ?? visibleMonth;
  const scheduled = selectedDay === null ? [...monthEvents.values()].flat() : monthEvents.get(date) ?? [];
  const details = selectedDay === null
    ? element('strong', 'Sự kiện trong tháng')
    : element('strong', `${formatSolar(solarDate(date))} · ${formatLunar(lunarDate(date))}`);
  calendarDetails.replaceChildren(details);
  if (scheduled.length) {
    const items = scheduled.map(({ event, day }) => {
      const solar = solarDate(day);
      return element('li', selectedDay === null ? `${solar.day}/${solar.month} · ${event.title}` : event.title);
    });
    const list = document.createElement('ul');
    list.append(...items);
    calendarDetails.append(list);
  } else {
    calendarDetails.append(element('p', selectedDay === null ? 'Tháng này chưa có sự kiện.' : 'Ngày này chưa có sự kiện.'));
  }
}

calendarMode.addEventListener('click', event => {
  const button = event.target.closest('button[data-calendar]');
  if (!button || button.dataset.calendar === mode) return;

  mode = button.dataset.calendar;
  visibleMonth = monthStart(selectedDay ?? visibleMonth, mode);
  for (const option of calendarMode.querySelectorAll('button')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  renderMonth();
});

document.querySelector('#calendar-prev').addEventListener('click', () => {
  visibleMonth = monthStart(visibleMonth - 1, mode);
  selectedDay = null;
  renderMonth();
});

document.querySelector('#calendar-next').addEventListener('click', () => {
  visibleMonth = monthStart(visibleMonth + 31, mode);
  selectedDay = null;
  renderMonth();
});

document.querySelector('#calendar-today').addEventListener('click', () => {
  selectedDay = today;
  visibleMonth = monthStart(today, mode);
  renderMonth();
});

calendarDays.addEventListener('click', event => {
  const button = event.target.closest('button[data-day]');
  if (!button) return;
  selectedDay = Number(button.dataset.day);
  renderMonth(true);
});

async function loadEvents() {
  try {
    const response = await fetch('important-dates.json');
    if (!response.ok) throw new Error('The dates config could not be loaded.');
    const config = await response.json();
    if (!Array.isArray(config.events)) throw new Error('The dates config needs an events array.');

    events = config.events.filter(isValidEvent);
    const skipped = config.events.length - events.length;
    showUpcoming();
    renderMonth();

    if (skipped) {
      datesStatus.textContent = `Có ${skipped} mục có thông tin chưa hợp lệ.`;
    } else if (upcomingEvents.hidden) {
      datesStatus.textContent = events.length ? 'Chưa có sự kiện nào sắp tới.' : 'Chưa có ngày quan trọng nào được thêm.';
    } else {
      datesStatus.hidden = true;
    }
  } catch (error) {
    datesStatus.textContent = 'Không thể tải danh sách ngày quan trọng. Vui lòng tải lại trang.';
    console.error(error);
  }
}

renderMonth();
calendar.hidden = false;
loadEvents();
