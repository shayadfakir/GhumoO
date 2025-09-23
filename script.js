document.addEventListener('DOMContentLoaded', () => {
    // Element Referances
    const homePage = document.getElementById('homePage');
    const nextBtn = document.getElementById('nextBtn');
    const budgetInput = document.getElementById('budgetInput');
    const locationInput = document.getElementById('locationInput');
    const transportInput = document.getElementById('transportInput');
    const locationSuggestions = document.getElementById('locationSuggestions');
    const adultCount = document.getElementById('adultCount');
    const childrenCount = document.getElementById('childrenCount');
    const seniorCount = document.getElementById('seniorCount');
    const tripDate = document.getElementById('tripDate');
    
   // Travel Input 
   const travelerType = document.getElementById('travelerType');
   const travelerCount = document.getElementById('travelerCount');
   const addTravelerBtn = document.getElementById('addTravelerBtn');
   const travelerList = document.getElementById('travelerList');
   const selectedTravelerCounts = document.getElementById('selectedTravelerCounts');
   const totalTravelersContainer = document.getElementById('totalTravelersContainer');
   const totalTravelerCount = document.getElementById('totalTravelerCount');

   // Mood 
   const moodLabels = document.querySelectorAll('.mood-option');
   const moodInput = document.getElementById('moodInput');

   // Profile dropdown
   const profileIcon = document.getElementById('profileIcon');
   const profileDropdown = document.getElementById('profileDropdown');

    //Saving Model
    const openCalculatorBtn = document.getElementById('openCalculatorBtn');
    const savingsModal = document.getElementById('savingsModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const calculateSavingsBtn = document.getElementById('calculateSavingsBtn');
    const savingsTripPlace = document.getElementById('savingsTripPlace');
    const monthsToSave = document.getElementById('monthsToSave');
    const tripTypeRadios = document.querySelectorAll('input[name="tripType"]');
    const estimatedCostSpan = document.getElementById('estimatedCost');
    const monthlySavingsSpan = document.getElementById('monthlySavings');
    const resultsDisplay = document.getElementById('resultsDisplay');
    const numberOfPersons = document.getElementById('numberOfPersons').value;

    //Misc
    const logButton = document.getElementById('log-button');
    const notesTextarea = document.getElementById('notes');
    const messageBox = document.getElementById('message-box');


     // ===== Profile dropdown logic =====
    profileIcon.addEventListener('click', (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle('hidden');
    });
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!profileDropdown.classList.contains('hidden')) {
            if (!profileIcon.contains(e.target) && !profileDropdown.contains(e.target)) {
                profileDropdown.classList.add('hidden');
            }
        }
    });


   //savings calculator modal
   openCalculatorBtn.addEventListener('click', () => {
    savingsModal.style.display = 'flex';
    savingsModal.classList.add('active');
    homePage.style.display = 'none';    
  });

  // Close the savings calculator modal
  closeModalBtn.addEventListener('click', () => {
    savingsModal.style.display = 'none';   
    savingsModal.classList.remove('active');
    homePage.style.display = 'block';    
  });

  calculateSavingsBtn.addEventListener('click', () => {
    const location = savingsTripPlace.value.trim();
    const months = parseInt(monthsToSave.value);
    const numberOfPersons = parseInt(document.getElementById('numberOfPersons').value); // Get the new input value
    let tripType;
    for (const radio of tripTypeRadios) if (radio.checked) tripType = radio.value;

    if (!location || !months || months <= 0 || !tripType || !numberOfPersons || numberOfPersons <= 0) {
        alert('Please fill out all fields correctly.');
        return;
    }

    // Base cost
    let baseCost = 100000;
    if (location.toLowerCase().includes("paris")) baseCost = 200000;
    else if (location.toLowerCase().includes("goa")) baseCost = 50000;
    else if (location.toLowerCase().includes("dubai")) baseCost = 150000;
    else if (location.toLowerCase().includes("manali")) baseCost = 40000;

    // Trip type multipliers
    let multiplier = 1;
    if (tripType === "elite") multiplier = 1.5;
    else if (tripType === "saver") multiplier = 0.7;

    const estimatedCost = baseCost * multiplier;
    const perMonth = estimatedCost / months;
    const perPersonMonthly = perMonth / numberOfPersons; // New calculation

    estimatedCostSpan.textContent = `₹${estimatedCost.toFixed(0)}`;
    monthlySavingsSpan.textContent = `₹${perMonth.toFixed(0)}`;
    
    // Create and display the new per-person savings result
    if (!document.getElementById('perPersonSavings')) {
        const perPersonSavingsEl = document.createElement('p');
        perPersonSavingsEl.classList.add('result-text');
        perPersonSavingsEl.innerHTML = `Each person needs to save per month: <span id="perPersonSavings">₹${perPersonMonthly.toFixed(0)}</span>`;
        resultsDisplay.appendChild(perPersonSavingsEl);
    } else {
        document.getElementById('perPersonSavings').textContent = `₹${perPersonMonthly.toFixed(0)}`;
    }

    // Show the results section
    resultsDisplay.classList.remove('hidden');
});
// Add a function to reset the form
function resetForm() {
    // Reset all input fields
    savingsTripPlace.value = '';
    monthsToSave.value = '';
    document.getElementById('numberOfPersons').value = '';
    
    // Uncheck all radio buttons
    tripTypeRadios.forEach(radio => radio.checked = false);
    
    // Hide the results section
    resultsDisplay.classList.add('hidden');
    
    // Reset the result spans (optional, as they will be hidden)
    estimatedCostSpan.textContent = '';
    monthlySavingsSpan.textContent = '';
    
    // Check if the per-person savings element exists and reset it
    const perPersonSavingsSpan = document.getElementById('perPersonSavings');
    if (perPersonSavingsSpan) {
        perPersonSavingsSpan.textContent = '';
    }
}

// Modify the close modal event listener
closeModalBtn.addEventListener('click', () => {
    // Reset the form before closing the modal
    resetForm();
    
    // Hide the modal and show the homepage
    savingsModal.style.display = 'none';
    savingsModal.classList.remove('active');
    homePage.style.display = 'block';
});

  // ===== Traveler multi-select =====

    function calculateTripCost(location, months, tripType) {
        let baseCost = locationCosts[location.toLowerCase()] || 20000;
        const totalCost = baseCost * typeMultipliers[tripType];
        const monthsMultiplier = 1 / (months * 0.1) + 1;
        return totalCost * monthsMultiplier;
    }




const travelerMap = {};
function renderTravelerList() {
    travelerList.innerHTML = '';
    let totalCount = 0;

    const hasTravelers = Object.keys(travelerMap).length > 0;

    // Show/hide the list and total count containers
    selectedTravelerCounts.classList.toggle('hidden', !hasTravelers);
    totalTravelersContainer.classList.toggle('hidden', !hasTravelers);

    // Iterate through the map and create list items
    for (const type in travelerMap) {
        if (travelerMap[type] > 0) {
            const count = travelerMap[type];
            totalCount += count;
            const listItem = document.createElement('li');
            listItem.classList.add('traveler-item');
            
            // Conditionally add the edit button based on traveler type
            const buttonsHtml = type === 'alone' ? 
                `<button class="remove-btn">Remove</button>` :
                `<button class="edit-btn">Edit</button>
                 <button class="remove-btn">Remove</button>`;

            listItem.innerHTML = `
                <span class="traveler-info">${type.charAt(0).toUpperCase() + type.slice(1)}: <strong>${count}</strong></span>
                <div class="traveler-buttons">
                    ${buttonsHtml}
                </div>
            `;
            
            // Add event listeners for the new buttons
            const editBtn = listItem.querySelector('.edit-btn');
            const removeBtn = listItem.querySelector('.remove-btn');

            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    const newCount = prompt(`Enter new number of ${type}s:`, count);
                    const parsedCount = parseInt(newCount, 10);
                    if (newCount !== null && !isNaN(parsedCount) && parsedCount > 0) {
                        travelerMap[type] = parsedCount;
                        renderTravelerList();
                    } else if (parsedCount === 0) {
                        // If user enters 0, remove the entry
                        delete travelerMap[type];
                        renderTravelerList();
                    }
                });
            }

            removeBtn.addEventListener('click', () => {
                delete travelerMap[type];
                renderTravelerList();
            });

            travelerList.appendChild(listItem);
        }
    }

    // Update the total count display
    totalTravelerCount.textContent = totalCount;
}

// Event listener for the dropdown
// Event listener for the dropdown
travelerType.addEventListener('change', () => {
    const selectedType = travelerType.value;

    if (selectedType === 'alone') {
        // Clear all previous selections and set 'alone' to 1
        for (const type in travelerMap) {
            delete travelerMap[type];
        }
        travelerMap['alone'] = 1;

        // Hide the input and button, then render the list
        travelerCount.classList.add('hidden');
        addTravelerBtn.classList.add('hidden');
        renderTravelerList();
    } else {
        // For other types, check if 'alone' was selected and remove it
        if ('alone' in travelerMap) {
            delete travelerMap['alone'];
        }
        // Show the input and button for a new selection
        travelerCount.classList.remove('hidden');
        addTravelerBtn.classList.remove('hidden');
        travelerCount.focus();
    }
});

// Event listener for the "Add" button
// Event listener for the "Add" button
addTravelerBtn.addEventListener('click', () => {
    const selectedType = travelerType.value;
    const count = parseInt(travelerCount.value, 10);

    // Basic validation
    if (isNaN(count) || count <= 0) {
        alert('Please enter a valid number of travelers.');
        return;
    }

    // Add/update the traveler count in the map
    // The previous code already did this, but let's double-check the logic.
    // It correctly adds or updates the count.
    travelerMap[selectedType] = count;

    // Reset the dropdown and input
    travelerType.value = '';
    travelerCount.value = '';
    travelerCount.classList.add('hidden');
    addTravelerBtn.classList.add('hidden');

    // Re-render the list
    renderTravelerList();
});

travelerCount.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        addTravelerBtn.click();
    }
});


  // ===== Mood selection =====
  moodLabels.forEach(label => {
  label.addEventListener('click', () => {
    // Toggle selected class
    label.classList.toggle('selected');

    // Collect all selected moods
    const selectedMoods = Array.from(document.querySelectorAll('.mood-option.selected'))
      .map(l => l.dataset.mood);

    // Store in hidden input
    moodInput.value = selectedMoods.join(',');
  });
});

     // ===== Next button =====
    nextBtn.addEventListener('click', () => {
        const budget = budgetInput.value || '';
        const location = locationInput.value || '';
        const tripDateVal = tripDate.value || '';
        const transport = transportInput.value || '';
        const selectedMoods = Array.from(document.querySelectorAll('.mood-options label.selected')).map(l => l.textContent);
        const totalTravelers = Object.values(travelerMap || {}).reduce((sum, n) => sum + Number(n), 0);
        console.log("Budget:", budget);
        console.log("Location:", location);
        console.log("Trip Date:", tripDateVal);
        console.log("Transport:", transport);
        console.log("Selected Moods:", selectedMoods.join(', '));
        console.log("Total Travelers:", totalTravelers);
        document.getElementById('homePage').classList.add('hidden');
    });


    // ===== Utility: message box =====
    function showMessage(message, classes) {
        messageBox.textContent = message;
        messageBox.className = `mt-4 p-3 rounded-lg text-sm text-center font-medium ${classes}`;
        messageBox.classList.remove('hidden');

        // Hide the message after a few seconds
        setTimeout(() => {
            messageBox.classList.add('hidden');
        }, 3000);
    }
});






