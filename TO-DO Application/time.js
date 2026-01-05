function waitForDinner(callback) {
    setTimeout(function() {
        const dinner = "Dinner is ready"; // Changed to lowercase 'dinner'
        callback(dinner); // Passing 'dinner' to the callback
    }, 20000);
}

// Callback function
waitForDinner(function(callback) {
    console.log(callback);
});

console.log("Playing a game");
