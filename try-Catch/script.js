// script.js

document.getElementById('checkValueBtn').addEventListener('click', handleCheckValue);

function handleCheckValue() {
    const inputElement = document.getElementById('inputValue');
    const inputValue = inputElement.value.trim();
    displaySpinner(true);

    setTimeout(() => {
        checkValue(inputValue);
        displaySpinner(false);
    }, 1000); // Simulate a delay for loading spinner
}

function checkValue(value) {
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = ''; // Clear previous results

    try {
        validateInput(value);

        const numberType = determineNumberType(value);
        resultsDiv.innerHTML += `<p class="success">${numberType}</p>`;
    } catch (error) {
        displayError(error.message);
    } finally {
        logProvidedValue(value);
    }
}

function validateInput(value) {
    if (value === "") {
        throw new Error('The input field cannot be empty. Please enter a value.');
    }
    if (isNaN(value)) {
        throw new Error('The value entered is not a valid number. Please enter a numeric value.');
    }
}

function determineNumberType(value) {
    if (isInteger(value)) {
        return 'The number entered is an integer.';
    }
    if (isFloat(value)) {
        return 'The number entered is a float.';
    }
    return 'The number entered is neither an integer nor a float.';
}

function isInteger(value) {
    return Number.isInteger(Number(value));
}

function isFloat(value) {
    return !Number.isNaN(Number(value)) && !Number.isInteger(Number(value));
}

function displayError(message) {
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML += `<p class="error">${message}</p>`;
}

function logProvidedValue(value) {
    console.log('The value provided was:', value);
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML += `<p>The value provided was: ${value}</p>`;
}

function displaySpinner(show) {
    const spinner = document.getElementById('spinner');
    spinner.style.display = show ? 'block' : 'none';
}
