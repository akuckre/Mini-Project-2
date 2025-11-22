//Mini Project 2: Course Explorer
//------------------------------//

//Global
let allCourses = [];      
let activeCourses = [];   
let currentlySelectedId = null;

//DOM references
const fileInput = document.getElementById('file-input');
const errorBox = document.getElementById('error-message');

const departmentSelect = document.getElementById('filter-department');
const levelSelect = document.getElementById('filter-level');
const creditsSelect = document.getElementById('filter-credits');
const instructorSelect = document.getElementById('filter-instructor');
const sortSelect = document.getElementById('sort-by');

const listContainer = document.getElementById('course-list');
const detailsContainer = document.getElementById('course-details');

//Class 
class Course {
  constructor(courseObj) {
    this.id = courseObj.id ?? 'Unknown ID';
    this.title = courseObj.title ?? 'Untitled course';
    this.department = courseObj.department ?? 'Unknown department';
    this.level = courseObj.level ?? null;
    this.credits = courseObj.credits ?? null;
    this.instructor = courseObj.instructor ?? null;
    this.semester = courseObj.semester ?? 'TBA';
    this.description = courseObj.description ?? 'No description available.';
  }

  //Null or missing instructors 
  getInstructorDisplay() {
    return this.instructor || 'TBA';
  }

  //HTML to display full course details
  getDetailsMarkup() {
    const levelText = this.level !== null ? this.level : 'N/A';
    const creditText = this.credits !== null ? this.credits : 'N/A';

    return `
      <h2>${this.id}</h2>
      <p><strong>Title:</strong> ${this.title}</p>
      <p><strong>Department:</strong> ${this.department}</p>
      <p><strong>Level:</strong> ${levelText}</p>
      <p><strong>Credits:</strong> ${creditText}</p>
      <p><strong>Instructor:</strong> ${this.getInstructorDisplay()}</p>
      <p><strong>Semester:</strong> ${this.semester}</p>
      <p>${this.description}</p>
    `;
  }
}

//Event handlers
fileInput.addEventListener('change', handleFileSelection);
departmentSelect.addEventListener('change', applyFiltersAndSorting);
levelSelect.addEventListener('change', applyFiltersAndSorting);
creditsSelect.addEventListener('change', applyFiltersAndSorting);
instructorSelect.addEventListener('change', applyFiltersAndSorting);
sortSelect.addEventListener('change', applyFiltersAndSorting);

//Reads JSON file
function handleFileSelection(event) {
  clearError();

  const files = event.target.files;
  if (!files || files.length === 0) {
    showError('Please choose a JSON file containing course data.');
    return;
  }

  const file = files[0];
  const reader = new FileReader();

  reader.onload = function (loadEvent) {
    try {
      const text = loadEvent.target.result;
      const rawData = JSON.parse(text);

      if (!Array.isArray(rawData)) {
        throw new Error('Top-level JSON structure is not an array.');
      }

      //Create Course objects from JSON
      allCourses = rawData.map(obj => new Course(obj));
      activeCourses = allCourses.slice();
      currentlySelectedId = null;

      buildFilterOptions();
      applyFiltersAndSorting();
    } catch (err) {
      allCourses = [];
      activeCourses = [];
      currentlySelectedId = null;
      renderCourseList();
      showError('Invalid JSON file format.');
    }
  };

  reader.onerror = function () {
    showError('Failed to read file. Please try again.');
  };

  reader.readAsText(file);
}

//Dropdown options 
function buildFilterOptions() {
  const deptSet = new Set();
  const levelSet = new Set();
  const creditsSet = new Set();
  const instructorSet = new Set();

  for (const c of allCourses) {
    if (c.department) deptSet.add(c.department);

    if (c.level !== null && c.level !== undefined) {
      levelSet.add(String(c.level));
    }

    if (c.credits !== null && c.credits !== undefined) {
      creditsSet.add(String(c.credits));
    }

    instructorSet.add(c.getInstructorDisplay());
  }

  populateSelect(departmentSelect, deptSet);
  populateSelect(levelSelect, levelSet);
  populateSelect(creditsSelect, creditsSet);
  populateSelect(instructorSelect, instructorSet);
}

//Update element from a Set of values
function populateSelect(selectEl, valueSet) {
  const values = Array.from(valueSet).sort((a, b) => a.localeCompare(b));
  selectEl.innerHTML = '';

  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'All';
  selectEl.appendChild(allOption);

  for (const val of values) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = val;
    selectEl.appendChild(opt);
  }
}

//Filters and sorting
function applyFiltersAndSorting() {
  //filter()
  activeCourses = allCourses.filter(course => {
    //Department filter
    if (departmentSelect.value !== 'all' &&
        course.department !== departmentSelect.value) {
      return false;
    }

    //Level filter
    if (levelSelect.value !== 'all' &&
        String(course.level) !== levelSelect.value) {
      return false;
    }

    //Credits filter
    if (creditsSelect.value !== 'all' &&
        String(course.credits) !== creditsSelect.value) {
      return false;
    }

    //Instructor filter
    if (instructorSelect.value !== 'all' &&
        course.getInstructorDisplay() !== instructorSelect.value) {
      return false;
    }

    return true;
  });

  //sort()
  sortCourses(activeCourses);
  renderCourseList();
}

//Sort helper
function sortCourses(courseArray) {
  const choice = sortSelect.value;

  if (choice === 'none') {
    return;
  }

  if (choice === 'id-asc') {
    courseArray.sort((a, b) => a.id.localeCompare(b.id));
  } else if (choice === 'id-desc') {
    courseArray.sort((a, b) => b.id.localeCompare(a.id));
  } else if (choice === 'title-asc') {
    courseArray.sort((a, b) => a.title.localeCompare(b.title));
  } else if (choice === 'title-desc') {
    courseArray.sort((a, b) => b.title.localeCompare(a.title));
  } else if (choice === 'semester-asc' || choice === 'semester-desc') {
    const direction = choice === 'semester-asc' ? 1 : -1;
    courseArray.sort((a, b) => {
      const [yearA, seasonA] = semesterToKey(a.semester);
      const [yearB, seasonB] = semesterToKey(b.semester);

      if (yearA !== yearB) {
        return (yearA - yearB) * direction;
      }
      return (seasonA - seasonB) * direction;
    });
  }
}

//Converts "Fall 2026" for comparison
function semesterToKey(semesterString) {
  if (typeof semesterString !== 'string') {
    return [9999, 5]; 
  }

  const parts = semesterString.split(' ');
  if (parts.length !== 2) {
    return [9999, 5];
  }

  const seasonName = parts[0];
  const year = parseInt(parts[1], 10);

  const seasonOrderMap = {
    Winter: 1,
    Spring: 2,
    Summer: 3,
    Fall: 4
  };

  const seasonOrder = seasonOrderMap[seasonName] ?? 5;
  const safeYear = Number.isNaN(year) ? 9999 : year;

  return [safeYear, seasonOrder];
}

//Renders course buttons 
function renderCourseList() {
  listContainer.innerHTML = '';

  if (activeCourses.length === 0) {
    const msg = document.createElement('p');
    msg.textContent = 'No courses match the current filters.';
    listContainer.appendChild(msg);

    detailsContainer.innerHTML =
      '<p class="placeholder-text">Select different filters or load a different file.</p>';
    currentlySelectedId = null;
    return;
  }

  for (const course of activeCourses) {
    const btn = document.createElement('button');
    btn.textContent = course.id;
    btn.className = 'course-list-item';
    if (course.id === currentlySelectedId) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => {
      currentlySelectedId = course.id;
      showCourseDetails(course);
      highlightSelectedButton();
    });

    listContainer.appendChild(btn);
  }

  //If nothing selected, default to first course
  if (!currentlySelectedId) {
    currentlySelectedId = activeCourses[0].id;
    showCourseDetails(activeCourses[0]);
    highlightSelectedButton();
  } else {
    const stillPresent = activeCourses.find(c => c.id === currentlySelectedId);
    if (!stillPresent) {
      currentlySelectedId = activeCourses[0].id;
      showCourseDetails(activeCourses[0]);
      highlightSelectedButton();
    }
  }
}

//Updates details panel
function showCourseDetails(course) {
  detailsContainer.innerHTML = course.getDetailsMarkup();
}

//Adds "selected" class to active course button
function highlightSelectedButton() {
  const buttons = listContainer.querySelectorAll('.course-list-item');
  buttons.forEach(btn => {
    if (btn.textContent === currentlySelectedId) {
      btn.classList.add('selected');
    } else {
      btn.classList.remove('selected');
    }
  });
}

//Error 
function showError(msg) {
  errorBox.textContent = msg;
}

function clearError() {
  errorBox.textContent = '';
}
