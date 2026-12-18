//const { use } = require("react");

const button = document.getElementById("uploadButton");
const fileOpener = document.getElementById("csvFileInput");
const taskSelect = document.getElementById("homework");
const discordLogin = document.getElementById("loginDiscord");
const fileConfirm = document.getElementById("fileConfirm");
const loadingGif = document.getElementById("loadingGif");
const goToUcilnica = document.getElementById("goToUcilnica");

const resultsDiv = document.getElementById("resultsSide");

const upArrow = document.getElementById("upArrow");
const downArrow = document.getElementById("downArrow");
const upperResults = document.getElementById("upperResults");
const lowerResults = document.getElementById("lowerResults");
const taskName = document.getElementById("taskName");
const noSubmissionsYet =document.getElementById("noSubmissionsYetDiv");
const divHoldingResultsTable = document.getElementById("resultsDiv");
const resultsText = document.getElementById("results");
const resultsPlacementColumn = document.getElementById("resultsPlacementColumn");
const resultsNameColumn = document.getElementById("resultsNameColumn");
const resultsTimeColumn = document.getElementById("resultsTimeColumn");

let params = new URLSearchParams(window.location.search);

let urlArray = ["https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53070", // zlivanje
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53071", // neboticniki
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53353", // mediane
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53699", // autocomplete
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53072", // vreca
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53073", // vzorec
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53074", // razporeditev
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53075", // druga
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=60002", // premer
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=54236", // otoki
    "https://ucilnica.fri.uni-lj.si/mod/assign/view.php?id=53076", // funkcije
    "",
    "",
    "",
    "",
    "",
];

let allTasks = ["zlivanje", "neboticniki", "mediane", "autocomplete", "vreca", "vzorec", "razporeditev", "druga", "premer", "otoki", "funkcije"];
let curTask = 0;
let placementColours = ["#ffe469", "#c9dde5", "#d46751", "#ffffff", "#705159"];
let placementImages = [`<img src="assets/1st.png", style="width: 64px;">`,
                        `<img src="assets/2nd.png", style="width:64px;">`,
                        `<img src="assets/3rd.png", style="width:64px;">`];

let results = {};
let username = "";

let data;
let curTaskHasMyName;

const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const resultsOldRendering = resultsText.style.display;

async function fetchResults() {
    results = await fetch("https://secret-worker.nejc-gostisa.workers.dev/", {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Reason": "results"
        }
    });
    
    results = await results.json();
    
    console.log(results);

    updateResults(curTask);
}

fetchResults();

function formatTime(time) {
    if (!time) {
        return "X";
    } else {
        if (time > 0) {
            return time + "ms";
        } else {
            switch (Math.floor(-time / 1000)) {
                case 0:
                    return `TLE on test ${-time % 1000}`
                case 1:
                    return `Wrong answer on test ${-time % 1000}`
                case 2:
                    return `Crash on test ${-time % 1000}`
                case 3:
                    return `Did not compile`
                case 4:
                    return `Output exceeded on test ${-time % 1000}`
                case 5:
                    return `Disallowed syscall on test ${-time % 1000}`
                default:
                    return "Unknown error"
            }
        }
    }
}

function generateResultRow(index, name, time) {
    time = time !== null && time !== "" && Number.isFinite(Number(time))
    ? Number(time)
    : null;

    placementString = time && time > 0 ? `<div class="rank-blob" style="--his-color: ${placementColours[Math.min(index, 3)]}">
                        <div class="whiteWithStroke">${index < 3 ? placementImages[index] : index+1 + "."}</div>
                        </div>` :
                        `<div class="rank-blob" style="--his-color: ${placementColours[4]}">
                        <div class="whiteWithStroke">DNF</div>
                        </div>`;

    nameString = `<div>${esc(name)}</div>`;

    timeString = `<div>${formatTime(time)}</div>`;

    return [placementString, nameString, timeString];
}

async function updateResults(index) {
    if ((!localStorage.getItem("taskUsername") || localStorage.getItem("taskUsername") === "[object Promise]") && localStorage.getItem("sessionId")) {
        let nameRequest = await fetch("https://secret-worker.nejc-gostisa.workers.dev/", {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Reason": "username",
                "sessionId": localStorage.getItem("sessionId")
            }
        });

        username = await nameRequest.text();
        localStorage.setItem("taskUsername", username);
    }

    taskSelect.selectedIndex = curTask;

    formatResults(index);

    if (curTaskHasMyName) {
        goToUcilnica.style.display = "block";
    } else {
        goToUcilnica.style.display = "none";
    }
}

function formatResults(index) {
    if (index < 0 || index >= allTasks.length) return "";

    resultsText.innerHTML = "";

    const task = allTasks[index];
    taskName.textContent = task;

    data = results[task] || [];

    if (data.length === 0) {
        console.log("no submissions for " + task);
        noSubmissionsYet.style.display = "flex";
        divHoldingResultsTable.style.display = "none";

        resultsPlacementColumn.innerHTML = "";
        resultsNameColumn.innerHTML = "";
        resultsTimeColumn.innerHTML = "";
        return;
    }

    noSubmissionsYet.style.display = "none";
    divHoldingResultsTable.style.display = "block";

    data.sort((a, b) => {
        if (!a["time"]) return 1;
        if (!b["time"]) return -1;
        if (a["time"] * b["time"] < 0) {
            return -a["time"];
        }
        return Math.abs(a["time"]) - Math.abs(b["time"]);
    });

    let wholeAssTable = "";

    curTaskHasMyName = false;

    for (let i = 0; i < data.length; i++) {
        let result = generateResultRow(i, data[i]["username"], data[i]["time"]);
        
        wholeAssTable += `<tr ${data[i]["username"] == localStorage.getItem("taskUsername") ?
            `style="background-color: #aecaae"` : ""
        }>
                                <td>${result[0]}</td>
                                <td>${result[1]}</td>
                                <td>${result[2]}</td>
                            </tr>`

        if (data[i]["username"] == localStorage.getItem("taskUsername")) {
            curTaskHasMyName = true;
        }
    }

    resultsText.innerHTML = wholeAssTable;
}

taskSelect.onchange = () => {
    curTask = taskSelect.selectedIndex;
    updateResults(curTask);
}

resultsDiv.onmouseenter = () => {
    upArrow.style.display = "block";
    downArrow.style.display = "block";
}

upArrow.onclick = () => {
    if (curTask > 0) {
        curTask--;
        updateResults(curTask);
    }
}

goToUcilnica.onclick = () => {
    window.location.href = urlArray[curTask];
}

downArrow.onclick = () => {
    if (curTask < allTasks.length - 1) {
        curTask++;
        updateResults(curTask);
    }
}

// the oauth code is single use
let loginCode = params.get("code");
const discordMarkup = discordLogin.innerHTML;

const hasAuth = () => Boolean(loginCode || localStorage.getItem("sessionId"));

const setLoginLocked = (locked) => {
    if (locked) {
        discordLogin.textContent = "Logged in with Discord :P";
        discordLogin.style.pointerEvents = "none";
        discordLogin.style.opacity = "0.5";
    } else {
        discordLogin.innerHTML = discordMarkup;
        discordLogin.style.pointerEvents = "";
        discordLogin.style.opacity = "";
    }
};

if (hasAuth()) setLoginLocked(true);

button.onclick = () => {
    if (!hasAuth()) {
        fileConfirm.textContent = "Please log in with Discord first.";
        return;
    }

    fileOpener.value = ""; // fires onchange
    fileOpener.click();
}

fileOpener.onchange = async () => {
    let file = await fileOpener.files[0];
    let task = taskSelect.value;

    console.log(task, file);
    let selectedTask = taskSelect.options[taskSelect.selectedIndex].text;

    let taskOptions = Array.from(taskSelect.options).map(option => option.text);

    console.log(selectedTask, file.name.split(".")[0], taskOptions.includes(file.name.split(".")[0]));

    if (file.name.split(".")[0] !== selectedTask && taskOptions.includes(file.name.split(".")[0])) {
        fileConfirm.textContent = "File name matches different task than selected. Please select the correct task from the dropdown.";
        return;
    }

    button.style.display = "none";
    loadingGif.style.display = "block";

    sendFile(file, task, loginCode);
}

async function sendFile(file, task, discordCode) {
    let text = await file.text();

    try {
        let response = await fetch("https://secret-worker.nejc-gostisa.workers.dev/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                filename: file.name,
                content: text,
                task: task,
                discordCode: discordCode,
                sessionId: localStorage.getItem("sessionId"),
                redirect_uri: window.location.origin
            })
        });

        let result = await response.json();

        console.log(result);

        // the worker hands back a session even when the github write failed
        if (result.sessionId) {
            localStorage.setItem("sessionId", result.sessionId);
            loginCode = null;
            if (params.has("code")) {
                params.delete("code");
                history.replaceState(null, "", window.location.pathname);
            }
            setLoginLocked(true);
        }

        if (result.success) {
            fileConfirm.textContent = "File uploaded successfully as " + result.filename + " for task " + result.task;
        } else if (result.error && /session|expired|log ?in|code/i.test(result.error)) {
            localStorage.removeItem("sessionId");
            loginCode = null;
            setLoginLocked(false);
            fileConfirm.textContent = "Error uploading file: " + result.error + " (log in again and retry.)";
        } else {
            fileConfirm.textContent = "Error uploading file: " + (result.error || "unknown error");
        }
    } catch (err) {
        fileConfirm.textContent = "Error uploading file: " + err;
    }

    loadingGif.style.display = "none";
    button.style.display = "block";
    fileOpener.value = "";
}

function analyseResults(text) {
    
}
